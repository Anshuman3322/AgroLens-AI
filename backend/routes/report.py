from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Dict, Any

from backend.services.pdf_service import generate_disease_report_pdf

router = APIRouter()

class ReportRequest(BaseModel):
    data: Dict[str, Any]

@router.post("/report")
async def generate_report(request: ReportRequest):
    """
    Generate a downloadable PDF report from existing prediction data.
    """
    try:
        pdf_buffer = generate_disease_report_pdf(request.data)
        
        disease_name = request.data.get("disease", "Report").replace(" ", "_")
        filename = f"AgroLens_{disease_name}.pdf"
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate report: {str(e)}")
