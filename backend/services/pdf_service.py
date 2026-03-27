import io
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet

def generate_disease_report_pdf(data: dict) -> io.BytesIO:
    """
    Generate a PDF report from the prediction/insights JSON data.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter,
                            rightMargin=40, leftMargin=40,
                            topMargin=40, bottomMargin=40)
    styles = getSampleStyleSheet()

    # Custom styles
    title_style = styles["Heading1"]
    title_style.alignment = 1  # Center
    title_style.textColor = colors.darkgreen

    heading_style = styles["Heading2"]
    heading_style.textColor = colors.darkblue
    heading_style.spaceAfter = 6

    body_style = styles["BodyText"]
    body_style.spaceAfter = 4

    elements = []

    # Title
    elements.append(Paragraph("AgroLens AI - Crop Health Report", title_style))
    elements.append(Spacer(1, 20))

    # Basic Info
    time_str = data.get("timestamp", "N/A")
    crop = data.get("crop", "Unknown")
    emoji = data.get("emoji", "")
    disease = data.get("disease", "Unknown")
    severity = str(data.get("severity", "Unknown")).title()
    confidence = data.get("confidence", 0)

    elements.append(Paragraph(f"<b>Scan Date:</b> {time_str}", body_style))
    elements.append(Paragraph(f"<b>Crop:</b> {crop} {emoji}", body_style))
    elements.append(Paragraph(f"<b>Detected Condition:</b> {disease}", body_style))
    elements.append(Paragraph(f"<b>Severity Level:</b> {severity}", body_style))
    elements.append(Paragraph(f"<b>AI Confidence:</b> {confidence}%", body_style))
    elements.append(Spacer(1, 15))

    # AI Recommendations (Structured Data)
    recs = data.get("recommendations", {})
    if recs:
        def add_section(title, items):
            if items:
                elements.append(Paragraph(title, heading_style))
                for item in items:
                    # Clean up bolding tags if any
                    clean_item = str(item).replace("**", "")
                    elements.append(Paragraph(f"• {clean_item}", body_style))
                elements.append(Spacer(1, 10))

        add_section("Causes", recs.get("causes", []))
        add_section("Symptoms", recs.get("symptoms", []))
        add_section("Prevention", recs.get("prevention", []))
        add_section("Treatment Plan", recs.get("treatment", []))
    else:
        # Fallback if AI recommendations failed but basic DB info exists
        elements.append(Paragraph("Solution Steps", heading_style))
        for step in data.get("solution_steps", []):
            elements.append(Paragraph(f"• {step.get('day', '')}: {step.get('action', '')}", body_style))

    doc.build(elements)
    buffer.seek(0)
    return buffer
