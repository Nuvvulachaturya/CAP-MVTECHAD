import os
from pathlib import Path
from typing import List, Dict, Any, Optional

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BASE_DIR / "mvtec_anomaly_detection"

def get_all_categories() -> List[str]:
    """Returns list of category names available in mvtec_anomaly_detection."""
    if not DATASET_DIR.exists():
        return []
    
    categories = []
    for item in sorted(os.listdir(DATASET_DIR)):
        cat_path = DATASET_DIR / item
        if cat_path.is_dir() and (cat_path / "train").exists():
            categories.append(item)
    return categories

def find_ground_truth(test_image_path: Path) -> Optional[Path]:
    """
    Find corresponding ground truth mask for a test image.
    Test path pattern: mvtec_anomaly_detection/<category>/test/<defect_type>/<filename>.png
    Ground truth pattern: mvtec_anomaly_detection/<category>/ground_truth/<defect_type>/<filename>_mask.png
    or mvtec_anomaly_detection/<category>/ground_truth/<defect_type>/<filename>.png
    """
    parts = test_image_path.parts
    if "test" not in parts:
        return None
    
    test_idx = parts.index("test")
    if test_idx + 1 >= len(parts):
        return None
    
    defect_type = parts[test_idx + 1]
    if defect_type == "good":
        return None  # Good samples have no defect mask
    
    filename = test_image_path.name
    stem = test_image_path.stem
    ext = test_image_path.suffix
    
    category_dir = Path(*parts[:test_idx])
    gt_dir = category_dir / "ground_truth" / defect_type
    
    if not gt_dir.exists():
        return None
        
    candidate_1 = gt_dir / f"{stem}_mask{ext}"
    if candidate_1.exists():
        return candidate_1
        
    candidate_2 = gt_dir / filename
    if candidate_2.exists():
        return candidate_2
        
    # Search for any file with matching stem
    for file in gt_dir.iterdir():
        if file.stem.startswith(stem):
            return file
            
    return None

def get_category_info(category: str) -> Dict[str, Any]:
    """Returns detailed statistics for a category."""
    cat_dir = DATASET_DIR / category
    if not cat_dir.exists():
        raise ValueError(f"Category '{category}' not found.")
        
    train_good = len(list((cat_dir / "train" / "good").glob("*.png"))) if (cat_dir / "train" / "good").exists() else 0
    
    test_dir = cat_dir / "test"
    test_breakdown = {}
    total_test = 0
    if test_dir.exists():
        for defect_folder in sorted(os.listdir(test_dir)):
            d_path = test_dir / defect_folder
            if d_path.is_dir():
                count = len(list(d_path.glob("*.png")))
                test_breakdown[defect_folder] = count
                total_test += count
                
    return {
        "category": category,
        "train_samples": train_good,
        "total_test_samples": total_test,
        "test_breakdown": test_breakdown
    }

def get_sample_images(category: str) -> List[Dict[str, Any]]:
    """Returns all test images for a category with ground truth metadata."""
    cat_dir = DATASET_DIR / category
    test_dir = cat_dir / "test"
    
    samples = []
    if not test_dir.exists():
        return samples
        
    for defect_folder in sorted(os.listdir(test_dir)):
        d_path = test_dir / defect_folder
        if not d_path.is_dir():
            continue
            
        for img_path in sorted(d_path.glob("*.png")):
            gt_path = find_ground_truth(img_path)
            samples.append({
                "id": f"{category}/test/{defect_folder}/{img_path.name}",
                "filename": img_path.name,
                "category": category,
                "defect_type": defect_folder,
                "is_anomaly": defect_folder != "good",
                "abs_path": str(img_path),
                "has_ground_truth": gt_path is not None,
                "gt_abs_path": str(gt_path) if gt_path else None
            })
            
    return samples
