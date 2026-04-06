from sqlalchemy import Column, Integer, String, ForeignKey
from app.db.session import Base


class ParsedLabResult(Base):
    __tablename__ = "parsed_lab_results"

    id = Column(Integer, primary_key=True, index=True)
    panel_id = Column(Integer, ForeignKey("parsed_lab_panels.id"), nullable=False)
    raw_test_name = Column(String, nullable=False)
    canonical_test_name = Column(String, nullable=True)
    loinc_code = Column(String, nullable=True)
    value = Column(String, nullable=True)
    units = Column(String, nullable=True)
    reference_range = Column(String, nullable=True)
    abnormal_flag = Column(String, nullable=True)
    validation_status = Column(String, nullable=True)