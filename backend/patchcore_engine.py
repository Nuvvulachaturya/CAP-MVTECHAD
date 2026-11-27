import os
import time
import math
import base64
import io
import pickle
from pathlib import Path
from typing import Dict, Any, List, Tuple, Optional

import numpy as np
import cv2
from PIL import Image
import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision import models, transforms

BASE_DIR = Path(__file__).resolve().parent.parent
MEMORY_BANK_DIR = BASE_DIR / "memory_banks"
MEMORY_BANK_DIR.mkdir(exist_ok=True)

IMAGE_SIZE = (224, 224)
TRANSFORM = transforms.Compose([
    transforms.Resize(IMAGE_SIZE),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406],
                         std=[0.229, 0.224, 0.225])
])

class FeatureExtractor(nn.Module):
    """ResNet-18 Backbone Feature Extractor for PatchCore."""
    def __init__(self):
        super().__init__()
        weights = models.ResNet18_Weights.DEFAULT
        self.model = models.resnet18(weights=weights)
        self.model.eval()
        
        for param in self.model.parameters():
            param.requires_grad = False
            
        self.outputs = {}
        self.model.layer2.register_forward_hook(self._get_hook("layer2"))
        self.model.layer3.register_forward_hook(self._get_hook("layer3"))
        
    def _get_hook(self, name: str):
        def hook(module, input, output):
            self.outputs[name] = output
        return hook
        
    def forward(self, x: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        self.outputs.clear()
        _ = self.model(x)
        return self.outputs["layer2"], self.outputs["layer3"]

def aggregate_patch_embeddings(layer2: torch.Tensor, layer3: torch.Tensor) -> Tuple[torch.Tensor, Tuple[int, int]]:
    """Locally aggregates and concatenates layer2 and layer3 feature maps."""
    f2 = F.avg_pool2d(layer2, kernel_size=3, stride=1, padding=1)
    f3 = F.avg_pool2d(layer3, kernel_size=3, stride=1, padding=1)
    
    f3_upsampled = F.interpolate(f3, size=f2.shape[-2:], mode="bilinear", align_corners=False)
    features = torch.cat([f2, f3_upsampled], dim=1) # (B, C, H, W)
    
    B, C, H, W = features.shape
    patches = features.permute(0, 2, 3, 1).reshape(B, H * W, C)
    return patches, (H, W)

def coreset_subsampling_torch(features: torch.Tensor, target_size: int = 1500) -> torch.Tensor:
    """Fast Torch Coreset Subsampling using Greedy Min-Max Distance."""
    n_samples = features.shape[0]
    if n_samples <= target_size:
        return features
        
    if n_samples > 8000:
        perm = torch.randperm(n_samples)[:8000]
        features = features[perm]
        n_samples = features.shape[0]
        
    selected_indices = [torch.randint(0, n_samples, (1,)).item()]
    min_distances = torch.norm(features - features[selected_indices[0]], dim=1)
    
    for _ in range(1, target_size):
        idx = torch.argmax(min_distances).item()
        selected_indices.append(idx)
        dist_to_new = torch.norm(features - features[idx], dim=1)
        min_distances = torch.minimum(min_distances, dist_to_new)
        
    return features[selected_indices]

class PatchCoreEngine:
    def __init__(self, device: str = "cpu"):
        self.device = torch.device("cuda" if torch.cuda.is_available() and device == "cuda" else "cpu")
        self.extractor = FeatureExtractor().to(self.device)
        self.memory_banks: Dict[str, torch.Tensor] = {}
        self.calibration_stats: Dict[str, Dict[str, float]] = {}

    def build_memory_bank(self, category: str, train_image_paths: List[Path], coreset_size: int = 1500) -> None:
        """Constructs memory bank and calibrates score statistics on normal training images."""
        cache_file = MEMORY_BANK_DIR / f"{category}_mb_v2.pt"
        
        if cache_file.exists():
            print(f"[PatchCore] Loading ultra-fast PyTorch memory bank for '{category}'...")
            data = torch.load(cache_file, map_location=self.device)
            self.memory_banks[category] = data["bank"].to(self.device)
            self.calibration_stats[category] = data["stats"]
            return

        print(f"[PatchCore] Extracting features for '{category}' ({len(train_image_paths)} normal images)...")
        all_patches = []
        
        with torch.no_grad():
            for path in train_image_paths:
                try:
                    img = Image.open(path).convert("RGB")
                    tensor = TRANSFORM(img).unsqueeze(0).to(self.device)
                    l2, l3 = self.extractor(tensor)
                    patches, _ = aggregate_patch_embeddings(l2, l3)
                    all_patches.append(patches.squeeze(0))
                except Exception as e:
                    print(f"Error loading {path}: {e}")
                    
        if not all_patches:
            raise ValueError(f"No valid images found for category '{category}'")
            
        full_patches = torch.cat(all_patches, dim=0) # (N, C)
        
        print(f"[PatchCore] Subsampling {full_patches.shape[0]} patches to {coreset_size} coreset vectors...")
        coreset = coreset_subsampling_torch(full_patches, target_size=coreset_size)
        
        # Calibrate normal patch distance statistics on training patches
        # Compute min distance to coreset for normal patches (using 1000 random normal patches)
        sample_normal_patches = full_patches[torch.randperm(full_patches.shape[0])[:1500]]
        dists = torch.cdist(sample_normal_patches, coreset, p=2) # (1500, coreset_size)
        min_dists, _ = torch.min(dists, dim=1) # (1500,)
        
        # Set baseline normal score (min_stat) and defect threshold (max_stat)
        min_score = float(torch.quantile(min_dists, 0.05).item())
        max_normal_score = float(torch.quantile(min_dists, 0.98).item())
        
        # Anomaly threshold begins at max_normal_score + margin
        stats = {
            "min_stat": round(min_score, 4),
            "normal_max": round(max_normal_score, 4),
            "max_stat": round(max_normal_score * 2.2, 4) # Scaled defect boundary
        }
        
        self.memory_banks[category] = coreset.to(self.device)
        self.calibration_stats[category] = stats
        
        torch.save({"bank": coreset.cpu(), "stats": stats}, cache_file)
        print(f"[PatchCore] Memory bank & calibration saved for '{category}': {stats}")

    def inspect_image(self, 
                      category: str, 
                      image_input: Any,
                      threshold: float = 0.5,
                      ground_truth_mask_path: Optional[Path] = None) -> Dict[str, Any]:
        """
        Runs sub-50ms PatchCore inference using PyTorch torch.cdist native vector matrix operations.
        """
        start_time = time.time()
        
        if category not in self.memory_banks:
            raise ValueError(f"Memory bank for category '{category}' is not loaded.")
            
        memory_bank = self.memory_banks[category] # (M, C)
        stats = self.calibration_stats.get(category, {"min_stat": 0.8, "normal_max": 1.5, "max_stat": 3.0})
        
        if isinstance(image_input, (str, Path)):
            pil_img = Image.open(image_input).convert("RGB")
        else:
            pil_img = image_input.convert("RGB")
            
        orig_w, orig_h = pil_img.size
        cv_orig = np.array(pil_img)[:, :, ::-1].copy()
        
        # 1. Feature Extraction (<15ms)
        tensor = TRANSFORM(pil_img).unsqueeze(0).to(self.device)
        with torch.no_grad():
            l2, l3 = self.extractor(tensor)
            patches, (grid_h, grid_w) = aggregate_patch_embeddings(l2, l3)
            patches_flat = patches.squeeze(0) # (grid_h*grid_w, C)
            
            # 2. Ultra-Fast PyTorch Native cdist Vector Search (<10ms)
            dists = torch.cdist(patches_flat, memory_bank, p=2) # (N_patches, M)
            min_dists, _ = torch.min(dists, dim=1) # (N_patches,)
            
            score_map = min_dists.reshape(1, 1, grid_h, grid_w)
            upsampled_map = F.interpolate(score_map, size=(orig_h, orig_w), mode="bilinear", align_corners=False)
            score_map_np = upsampled_map.squeeze().cpu().numpy()

        # 3. Gaussian Blur Smoothing
        smoothed_map = cv2.GaussianBlur(score_map_np, (33, 33), 4)
        raw_anomaly_score = float(np.max(smoothed_map))
        
        # 4. Calibrated Score Normalization
        min_s = stats.get("min_stat", 0.8)
        max_s = stats.get("max_stat", 3.0)
        norm_max = stats.get("normal_max", 1.5)
        
        # Normalized map (0.0 to 1.0) relative to normal training patch distribution
        denom = max(max_s - min_s, 1e-4)
        normalized_heatmap = np.clip((smoothed_map - min_s) / denom, 0.0, 1.0)
        
        # Dynamic Threshold Evaluation
        # Effective anomaly boundary score corresponding to user threshold
        cutoff_score = min_s + threshold * (max_s - min_s)
        
        # Binary Defect Mask
        binary_mask = (smoothed_map >= cutoff_score).astype(np.uint8) * 255
        
        # Defect Surface Area Coverage %
        defect_pixels = np.sum(binary_mask > 0)
        total_pixels = orig_w * orig_h
        defect_area_pct = round(float((defect_pixels / total_pixels) * 100.0), 2)
        
        # Pass/Fail Decision
        is_defect = bool(raw_anomaly_score >= cutoff_score and defect_area_pct > 0.02)
        status_label = "DEFECT DETECTED" if is_defect else "PASS / QUALITY ASSURED"
        
        # Calibrated Confidence % (0 - 100%)
        confidence = float(np.clip(((raw_anomaly_score - min_s) / denom) * 100.0, 0.0, 100.0))
        
        # Bounding Box Detection
        contours, _ = cv2.findContours(binary_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        bounding_boxes = []
        cv_annotated = cv_orig.copy()
        
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area > 10:
                x, y, w, h = cv2.boundingRect(cnt)
                bounding_boxes.append({
                    "x": int(x), "y": int(y), "w": int(w), "h": int(h), "area": float(round(area, 1))
                })
                cv2.rectangle(cv_annotated, (x, y), (x + w, y + h), (0, 0, 255) if is_defect else (0, 255, 0), 2)
                cv2.putText(cv_annotated, f"Defect ({int(area)}px)", (x, max(15, y - 5)),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 255), 1, cv2.LINE_AA)

        # Colorize Heatmap & Overlay
        heatmap_uint8 = (normalized_heatmap * 255).astype(np.uint8)
        color_heatmap = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
        overlay = cv2.addWeighted(cv_orig, 0.5, color_heatmap, 0.5, 0)
        
        # Ground Truth Evaluation
        iou_score = None
        dice_score = None
        cv_gt_viz = None
        if ground_truth_mask_path and ground_truth_mask_path.exists():
            try:
                gt_img = cv2.imread(str(ground_truth_mask_path), cv2.IMREAD_GRAYSCALE)
                if gt_img is not None:
                    gt_resized = cv2.resize(gt_img, (orig_w, orig_h), interpolation=cv2.INTER_NEAREST)
                    gt_binary = (gt_resized > 128).astype(np.uint8)
                    pred_binary = (binary_mask > 0).astype(np.uint8)
                    
                    intersection = np.logical_and(gt_binary, pred_binary).sum()
                    union = np.logical_or(gt_binary, pred_binary).sum()
                    iou_score = round(float(intersection / union) if union > 0 else 1.0, 4)
                    dice_score = round(float(2 * intersection / (gt_binary.sum() + pred_binary.sum())) if (gt_binary.sum() + pred_binary.sum()) > 0 else 1.0, 4)
                    
                    cv_gt_viz = cv_orig.copy()
                    gt_color = np.zeros_like(cv_orig)
                    gt_color[:, :, 2] = gt_binary * 255
                    cv_gt_viz = cv2.addWeighted(cv_gt_viz, 0.6, gt_color, 0.4, 0)
            except Exception as e:
                print(f"GT Eval Error: {e}")

        latency_ms = round((time.time() - start_time) * 1000.0, 1)
        
        def to_b64(cv_img):
            _, buf = cv2.imencode(".jpg", cv_img, [int(cv2.IMWRITE_JPEG_QUALITY), 80])
            return base64.b64encode(buf).decode("utf-8")
            
        def mask_to_b64(mask_img):
            _, buf = cv2.imencode(".png", mask_img)
            return base64.b64encode(buf).decode("utf-8")
            
        return {
            "category": category,
            "status": status_label,
            "is_defect": is_defect,
            "anomaly_score": round(raw_anomaly_score, 4),
            "calibrated_confidence": round(confidence, 1),
            "defect_area_pct": defect_area_pct,
            "threshold_used": threshold,
            "latency_ms": latency_ms,
            "bounding_boxes": bounding_boxes,
            "iou_score": iou_score,
            "dice_score": dice_score,
            "image_dimensions": {"width": orig_w, "height": orig_h},
            "images_b64": {
                "original": to_b64(cv_orig),
                "annotated": to_b64(cv_annotated),
                "heatmap": to_b64(color_heatmap),
                "overlay": to_b64(overlay),
                "binary_mask": mask_to_b64(binary_mask),
                "ground_truth": to_b64(cv_gt_viz) if cv_gt_viz is not None else None
            },
            "raw_heatmap_matrix": cv2.resize(normalized_heatmap, (112, 112)).tolist(),
            "stats": stats
        }
