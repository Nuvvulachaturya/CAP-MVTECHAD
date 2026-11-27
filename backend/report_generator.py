import base64
import io
from datetime import datetime
from typing import Dict, Any, Optional

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Image as RLImage, Table, TableStyle, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

def generate_pdf_report(inspection_data: Dict[str, Any], 
                         operator_name: str = "Quality Inspector #402", 
                         notes: str = "Standard automated assembly line inspection check.") -> bytes:
    """Generates a formal PDF Quality Control Inspection Report."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor('#0f172a')
    )
    
    subtitle_style = ParagraphStyle(
        'SubTitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.HexColor('#64748b')
    )
    
    section_header = ParagraphStyle(
        'SectionHeader',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=colors.HexColor('#1e293b'),
        spaceBefore=10,
        spaceAfter=6
    )
    
    normal_text = ParagraphStyle(
        'NormalText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#334155')
    )

    story = []
    
    # Header Banner
    is_defect = inspection_data.get("is_defect", False)
    status_bg = "#fef2f2" if is_defect else "#f0fdf4"
    status_color = "#dc2626" if is_defect else "#16a34a"
    status_text = inspection_data.get("status", "INSPECTED")
    
    header_data = [
        [
            Paragraph("<b>VisionGuard AI</b><br/><font size=8 color='#64748b'>Visual Quality Control System</font>", title_style),
            Paragraph(f"<font color='{status_color}'><b>{status_text}</b></font>", ParagraphStyle('HeaderStatus', fontName='Helvetica-Bold', fontSize=14, alignment=2))
        ]
    ]
    header_table = Table(header_data, colWidths=[4.0 * inch, 3.5 * inch])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e2e8f0'), spaceBefore=0, spaceAfter=10))
    
    # Metadata Table
    timestamp_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    category = inspection_data.get("category", "N/A").upper()
    score = inspection_data.get("anomaly_score", 0.0)
    confidence = inspection_data.get("calibrated_confidence", 0.0)
    area_pct = inspection_data.get("defect_area_pct", 0.0)
    latency = inspection_data.get("latency_ms", 0.0)
    
    meta_table_data = [
        [Paragraph("<b>Inspection Date:</b>", normal_text), Paragraph(timestamp_str, normal_text),
         Paragraph("<b>Product Category:</b>", normal_text), Paragraph(category, normal_text)],
        [Paragraph("<b>Operator ID:</b>", normal_text), Paragraph(operator_name, normal_text),
         Paragraph("<b>Inference Latency:</b>", normal_text), Paragraph(f"{latency} ms", normal_text)],
        [Paragraph("<b>Anomaly Score:</b>", normal_text), Paragraph(f"{score:.4f}", normal_text),
         Paragraph("<b>Calibrated Confidence:</b>", normal_text), Paragraph(f"{confidence}%", normal_text)],
        [Paragraph("<b>Defect Surface Area:</b>", normal_text), Paragraph(f"{area_pct}%", normal_text),
         Paragraph("<b>Decision Threshold:</b>", normal_text), Paragraph(str(inspection_data.get("threshold_used", 0.5)), normal_text)]
    ]
    
    meta_table = Table(meta_table_data, colWidths=[1.4 * inch, 2.2 * inch, 1.5 * inch, 2.4 * inch])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8fafc')),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 12))
    
    # Image Visualizations (Original, Heatmap Overlay, Binary Mask)
    story.append(Paragraph("Visual Inspection & Anomaly Heatmaps", section_header))
    
    images_b64 = inspection_data.get("images_b64", {})
    img_width = 2.4 * inch
    img_height = 2.4 * inch
    
    def b64_to_rl_image(b64_str, width, height):
        if not b64_str:
            return Paragraph("N/A", normal_text)
        img_bytes = base64.b64decode(b64_str)
        img_buf = io.BytesIO(img_bytes)
        return RLImage(img_buf, width=width, height=height)
        
    orig_img = b64_to_rl_image(images_b64.get("annotated") or images_b64.get("original"), img_width, img_height)
    overlay_img = b64_to_rl_image(images_b64.get("overlay"), img_width, img_height)
    mask_img = b64_to_rl_image(images_b64.get("binary_mask"), img_width, img_height)
    
    img_grid_data = [
        [orig_img, overlay_img, mask_img],
        [Paragraph("<font color='#475569'><b>Original + Bounding Boxes</b></font>", ParagraphStyle('Cap1', fontName='Helvetica', fontSize=8, alignment=1)),
         Paragraph("<font color='#475569'><b>PatchCore Heatmap Overlay</b></font>", ParagraphStyle('Cap2', fontName='Helvetica', fontSize=8, alignment=1)),
         Paragraph("<font color='#475569'><b>Defect Segmentation Mask</b></font>", ParagraphStyle('Cap3', fontName='Helvetica', fontSize=8, alignment=1))]
    ]
    
    img_table = Table(img_grid_data, colWidths=[2.5 * inch, 2.5 * inch, 2.5 * inch])
    img_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
    ]))
    story.append(img_table)
    story.append(Spacer(1, 12))
    
    # Bounding Boxes Coordinates Table
    bboxes = inspection_data.get("bounding_boxes", [])
    story.append(Paragraph(f"Detected Defect Zones ({len(bboxes)} regions found)", section_header))
    
    if bboxes:
        bbox_rows = [[Paragraph("<b>Region #</b>", normal_text), Paragraph("<b>X</b>", normal_text), Paragraph("<b>Y</b>", normal_text), Paragraph("<b>Width</b>", normal_text), Paragraph("<b>Height</b>", normal_text), Paragraph("<b>Area (px)</b>", normal_text)]]
        for idx, box in enumerate(bboxes[:5]): # Top 5
            bbox_rows.append([
                Paragraph(f"Zone #{idx + 1}", normal_text),
                Paragraph(str(box["x"]), normal_text),
                Paragraph(str(box["y"]), normal_text),
                Paragraph(str(box["w"]), normal_text),
                Paragraph(str(box["h"]), normal_text),
                Paragraph(str(box["area"]), normal_text)
            ])
        bbox_table = Table(bbox_rows, colWidths=[1.2 * inch, 1.2 * inch, 1.2 * inch, 1.2 * inch, 1.2 * inch, 1.5 * inch])
        bbox_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#e2e8f0')),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('TOPPADDING', (0, 0), (-1, -1), 3),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
        ]))
        story.append(bbox_table)
    else:
        story.append(Paragraph("<i>No discrete defect bounding boxes detected above threshold. Item passed visual quality parameters.</i>", normal_text))
        
    story.append(Spacer(1, 14))
    
    # Notes & Sign-off Block
    story.append(Paragraph("Inspector Remarks & Authorization", section_header))
    remarks_text = f"<b>Notes:</b> {notes}"
    story.append(Paragraph(remarks_text, normal_text))
    story.append(Spacer(1, 15))
    
    sig_data = [
        [Paragraph("<b>Operator Signature:</b> ___________________________", normal_text),
         Paragraph("<b>QA Supervisor Sign-off:</b> ___________________________", normal_text)]
    ]
    sig_table = Table(sig_data, colWidths=[3.75 * inch, 3.75 * inch])
    story.append(sig_table)

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
