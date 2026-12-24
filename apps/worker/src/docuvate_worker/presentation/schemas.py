# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

from __future__ import annotations

from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from docuvate_worker.domain.label_automation_policy import (
    LabelAutoAssignPreset,
    LabelSuggestionPreset,
)


class ExtractRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    mime_type: str = Field(validation_alias="mime_type")
    content_base64: str
    engine: str | None = None
    embedding_density_state: EmbeddingDensityStateModel | None = Field(
        default=None, validation_alias="embeddingDensityState"
    )
    build_exact_fact_index: bool = Field(default=False, validation_alias="buildExactFactIndex")


class CompareRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    mime_type: str = Field(validation_alias="mime_type")
    content_base64: str
    engines: list[str] = Field(default_factory=list)
    max_pages: int | None = Field(default=3, validation_alias="max_pages", ge=1, le=50)


class ExtractedField(BaseModel):
    key: str
    value: str
    confidence: float | None = Field(default=None, ge=0.0, le=1.0)


class ExtractionImageModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    page: int = Field(ge=1)
    x: float = Field(ge=0.0, le=1.0)
    y: float = Field(ge=0.0, le=1.0)
    width: float = Field(ge=0.0, le=1.0)
    height: float = Field(ge=0.0, le=1.0)
    kind: str
    caption: str | None = None
    thumbnail_png_base64: str = Field(serialization_alias="thumbnailPngBase64")


class ExtractionBlockModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    page: int = Field(ge=1)
    x: float = Field(ge=0.0, le=1.0)
    y: float = Field(ge=0.0, le=1.0)
    width: float = Field(ge=0.0, le=1.0)
    height: float = Field(ge=0.0, le=1.0)
    text: str
    block_index: int | None = Field(default=None, serialization_alias="blockIndex")


class TacoSpanSuggestionModel(BaseModel):
    row: int
    col: int
    row_span: int = Field(serialization_alias="rowSpan")
    col_span: int = Field(serialization_alias="colSpan")
    confidence: float


class TacoTableModel(BaseModel):
    table_index: int = Field(serialization_alias="tableIndex")
    column_count: int = Field(serialization_alias="columnCount")
    header_row_count: int = Field(serialization_alias="headerRowCount")
    header_method: str = Field(serialization_alias="headerMethod")
    span_suggestions: list[TacoSpanSuggestionModel] = Field(
        default_factory=list, serialization_alias="spanSuggestions"
    )


class TacoStageModel(BaseModel):
    availability: str
    tables: list[TacoTableModel] = Field(default_factory=list)


class NestStageModel(BaseModel):
    availability: str
    label_id: str | None = Field(default=None, serialization_alias="labelId")
    group_id: str | None = Field(default=None, serialization_alias="groupId")
    confidence: float = 0.0
    novel: bool = False
    coarse_auto_apply: bool = Field(default=False, serialization_alias="coarseAutoApply")
    fine_suggest: bool = Field(default=False, serialization_alias="fineSuggest")


class KiteIndexChunkModel(BaseModel):
    chunk_id: str = Field(serialization_alias="chunkId")
    level: str
    text: str
    embedding_dim: int = Field(serialization_alias="embeddingDim")


class KiteIndexStageModel(BaseModel):
    availability: str
    chunks: list[KiteIndexChunkModel] = Field(default_factory=list)
    candidate_reader_available: bool = Field(
        default=False, serialization_alias="candidateReaderAvailable"
    )


class RepresentationUnitModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    unit_index: int = Field(serialization_alias="unitIndex")
    kind: str
    text: str
    page: int | None = None
    x: float | None = None
    y: float | None = None
    width: float | None = Field(default=None, serialization_alias="width")
    height: float | None = None
    char_start: int | None = Field(default=None, serialization_alias="charStart")
    char_end: int | None = Field(default=None, serialization_alias="charEnd")
    vector_scale: float = Field(serialization_alias="vectorScale")
    vector_int8_base64: str = Field(serialization_alias="vectorInt8Base64")
    binary_code_base64: str = Field(serialization_alias="binaryCodeBase64")


class FactProvenanceModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    page: int | None = None
    x: float | None = None
    y: float | None = None
    width: float | None = None
    height: float | None = None
    char_start: int | None = Field(default=None, serialization_alias="charStart")
    char_end: int | None = Field(default=None, serialization_alias="charEnd")


class ExtractedFactModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    kind: str
    predicate_key: str = Field(serialization_alias="predicateKey")
    confidence: float = Field(ge=0.0, le=1.0)
    provenance: FactProvenanceModel
    value_text: str | None = Field(default=None, serialization_alias="valueText")
    amount_numeric: float | None = Field(default=None, serialization_alias="amountNumeric")
    currency_code: str | None = Field(default=None, serialization_alias="currencyCode")
    value_date_iso: str | None = Field(default=None, serialization_alias="valueDateIso")
    table_index: int | None = Field(default=None, serialization_alias="tableIndex")
    row_index: int | None = Field(default=None, serialization_alias="rowIndex")
    col_index: int | None = Field(default=None, serialization_alias="colIndex")


class DocumentRepresentationModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    encoder_id: str = Field(serialization_alias="encoderId")
    encoder_revision: str = Field(serialization_alias="encoderRevision")
    representation_version: int = Field(serialization_alias="representationVersion")
    units: list[RepresentationUnitModel] = Field(default_factory=list)
    document_mean_scale: float = Field(serialization_alias="documentMeanScale")
    document_mean_int8_base64: str = Field(serialization_alias="documentMeanInt8Base64")
    document_max_scale: float = Field(serialization_alias="documentMaxScale")
    document_max_int8_base64: str = Field(serialization_alias="documentMaxInt8Base64")


class RepresentationFromTextRequest(BaseModel):
    text: str = Field(min_length=1)


class PageTransformModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    page: int = Field(ge=1)
    rotation_quarter_turns: int = Field(ge=0, le=3, serialization_alias="rotationQuarterTurns")


class CpuPipelineExtractModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    taco: TacoStageModel
    nest: NestStageModel
    kite_index: KiteIndexStageModel = Field(serialization_alias="kiteIndex")


class ExtractResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    text: str
    fields: list[ExtractedField]
    field_suggestions: list[ExtractedField] = Field(
        default_factory=list, serialization_alias="fieldSuggestions"
    )
    blocks: list[ExtractionBlockModel] = Field(default_factory=list)
    markdown: str | None = None
    layout_ir: dict[str, object] | None = Field(default=None, serialization_alias="layoutIr")
    layout_reconstruction_reliable: bool | None = Field(
        default=None, serialization_alias="layoutReconstructionReliable"
    )
    layout_unreliable_reason: str | None = Field(
        default=None, serialization_alias="layoutUnreliableReason"
    )
    engine: str | None = None
    cpu_pipeline: CpuPipelineExtractModel | None = Field(
        default=None, serialization_alias="cpuPipeline"
    )
    document_representation: DocumentRepresentationModel | None = Field(
        default=None, serialization_alias="documentRepresentation"
    )
    extracted_facts: list[ExtractedFactModel] | None = Field(
        default=None, serialization_alias="extractedFacts"
    )
    preview_pdf_base64: str | None = Field(default=None, serialization_alias="previewPdfBase64")
    images: list[ExtractionImageModel] = Field(default_factory=list)
    page_transforms: list[PageTransformModel] = Field(
        default_factory=list, serialization_alias="pageTransforms"
    )


class BuildFactsFromTextRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    mime_type: str = Field(validation_alias="mime_type")
    text: str = Field(min_length=0)
    content_base64: str | None = None
    blocks: list[ExtractionBlockModel] = Field(default_factory=list)


class BuildFactsFromTextResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    extracted_facts: list[ExtractedFactModel] = Field(
        default_factory=list, serialization_alias="extractedFacts"
    )
    wall_time_ms: float = Field(serialization_alias="wallTimeMs")


class EngineInfo(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    label: str
    description: str
    available: bool = True
    arena_eligible: bool = Field(default=True, serialization_alias="arenaEligible")


class EngineListResponse(BaseModel):
    engines: list[EngineInfo]


class CompareEngineResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    engine: str
    elapsed_ms: int = Field(serialization_alias="elapsedMs", ge=0)
    error: str | None = None
    text: str | None = None
    char_count: int | None = Field(default=None, serialization_alias="charCount", ge=0)
    block_count: int | None = Field(default=None, serialization_alias="blockCount", ge=0)
    fields: list[ExtractedField] = Field(default_factory=list)


class CompareResponse(BaseModel):
    engines: list[str]
    items: list[CompareEngineResponse]


class EmbedRequest(BaseModel):
    texts: list[str] = Field(min_length=1, max_length=32)
    input_type: str = Field(default="passage", pattern="^(passage|query)$")


class EmbedResponse(BaseModel):
    model: str
    embeddings: list[list[float]]


class HealthResponse(BaseModel):
    status: str


class ExtractCapacityResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    recommended_concurrent_extractions: int = Field(
        serialization_alias="recommendedConcurrentExtractions", ge=1
    )
    active_extract_jobs: int = Field(serialization_alias="activeExtractJobs", ge=0)
    extract_slots_free: int = Field(serialization_alias="extractSlotsFree", ge=0)
    memory_available_bytes: int | None = Field(
        serialization_alias="memoryAvailableBytes", ge=0, default=None
    )
    evictable_model_bytes: int = Field(serialization_alias="evictableModelBytes", ge=0)
    cgroup_limit_bytes: int | None = Field(
        serialization_alias="cgroupLimitBytes", ge=0, default=None
    )


class HardwareCapabilitiesResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    device: str
    vram_mb: int = Field(serialization_alias="vramMb", ge=0)
    gpu_available: bool = Field(serialization_alias="gpuAvailable")
    capabilities: dict[str, bool]


class MlRetrainRunRequest(BaseModel):
    job_id: str
    family_id: str
    correction_count: int = 0


class MlRetrainRunResponse(BaseModel):
    version_tag: str
    metrics: dict[str, float]
    row_count: int
    dataset_version: str
    artifact_uri: str | None = None
    external_run_id: str | None = None
    notes: str


class MlResolvedModelResponse(BaseModel):
    family_id: str
    version_tag: str
    artifact_uri: str | None = None
    source: str


class LabelFieldSpec(BaseModel):
    key: str
    label: str
    field_type: str = Field(default="text", alias="field_type")


class LabelFieldCorrectionExample(BaseModel):
    field_key: str = Field(validation_alias="field_key")
    value: str
    label_tag_ids: list[str] = Field(default_factory=list, validation_alias="label_tag_ids")
    label: str = ""
    field_type: str = Field(default="text", validation_alias="field_type")


class LabelFieldsExtractRequest(BaseModel):
    text: str
    tag_name: str = Field(validation_alias="tag_name")
    fields: list[LabelFieldSpec] = Field(default_factory=list)
    examples: list[LabelFieldCorrectionExample] = Field(default_factory=list)


class SchemaFieldBlock(BaseModel):
    page: int
    x: float
    y: float
    width: float
    height: float
    text: str


class SchemaFieldSpec(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    key: str
    label: str
    field_type: str = Field(default="text", validation_alias="fieldType")
    description: str = ""
    positive_examples: list[str] = Field(default_factory=list, validation_alias="positiveExamples")
    negative_examples: list[str] = Field(default_factory=list, validation_alias="negativeExamples")


class SchemaFieldPage(BaseModel):
    """Physical page size; needed for distances. ``page`` is one-based like blocks."""

    page: int = Field(ge=1)
    width: float = Field(gt=0)
    height: float = Field(gt=0)


class SchemaFieldPosition(BaseModel):
    """The box a person confirmed a value at (one-based page, page-relative coordinates)."""

    page: int = Field(ge=1)
    x0: float = Field(ge=0, le=1)
    y0: float = Field(ge=0, le=1)
    x1: float = Field(ge=0, le=1)
    y1: float = Field(ge=0, le=1)


class SchemaFieldConfirmed(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    field_key: str = Field(validation_alias="fieldKey")
    value: str
    blocks: list[SchemaFieldBlock] = Field(default_factory=list)
    position: SchemaFieldPosition | None = None
    pages: list[SchemaFieldPage] = Field(default_factory=list)


class MlPlanModel(BaseModel):
    """The resolved schema-field ranker binding pinned for this job."""

    model_config = ConfigDict(populate_by_name=True)

    implementation_id: str = Field(validation_alias="implementationId", max_length=64)
    artifact_id: str | None = Field(default=None, validation_alias="artifactId", max_length=64)
    artifact_digest: str | None = Field(
        default=None, validation_alias="artifactDigest", max_length=64
    )
    encoder_space_id: str | None = Field(
        default=None, validation_alias="encoderSpaceId", max_length=200
    )


class SchemaFieldsExtractRequest(BaseModel):
    blocks: list[SchemaFieldBlock] = Field(default_factory=list)
    fields: list[SchemaFieldSpec] = Field(default_factory=list)
    confirmed: list[SchemaFieldConfirmed] = Field(default_factory=list)
    pages: list[SchemaFieldPage] = Field(default_factory=list)
    ml_plan: MlPlanModel | None = Field(default=None, validation_alias="mlPlan")


class SchemaFieldCandidate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    unit_id: str = Field(serialization_alias="unitId")
    value: str
    page: int
    bbox: list[float]
    path: str
    score: float


class SchemaFieldResult(BaseModel):
    key: str
    value: str
    confidence: float
    page: int
    bbox: list[float]
    abstained: bool
    # Set by Prism only; omitted from incumbent responses.
    decision: str | None = None
    reason: str | None = None
    unit_id: str | None = Field(default=None, serialization_alias="unitId")
    candidates: list[SchemaFieldCandidate] | None = None


class SchemaFieldsExtractResponse(BaseModel):
    model_version: str = Field(serialization_alias="modelVersion")
    fields: list[SchemaFieldResult] = Field(default_factory=list)
    implementation_id: str | None = Field(default=None, serialization_alias="implementationId")
    artifact_digest: str | None = Field(default=None, serialization_alias="artifactDigest")
    diagnostics: dict[str, float] | None = None


class LabelFieldsExtractResponse(BaseModel):
    fields: list[ExtractedField] = Field(default_factory=list)


class HeuristicFieldSuggestionsRequest(BaseModel):
    text: str = Field(min_length=1)


class HeuristicFieldSuggestionsResponse(BaseModel):
    fields: list[ExtractedField] = Field(default_factory=list)


class LayoutIrWireModel(BaseModel):
    model_config = ConfigDict(extra="allow")

    version: int = Field(ge=1, le=1)
    pages: list[dict[str, object]] = Field(min_length=1, max_length=100)

    @model_validator(mode="after")
    def _element_bounds(self) -> Self:
        from docuvate_worker.infrastructure.layout.layout_ir_limits import (  # noqa: PLC0415
            MAX_LAYOUT_BLOCKS,
            MAX_LAYOUT_ELEMENTS,
            MAX_LAYOUT_LINES,
            MAX_LAYOUT_TABLES,
            MAX_LAYOUT_VECTORS,
            MAX_LAYOUT_WIDGETS,
        )

        blocks = lines = tables = vectors = widgets = 0
        for p in self.pages:
            blocks_val = p.get("blocks")
            if isinstance(blocks_val, list):
                blocks += len(blocks_val)
            lines_val = p.get("lines")
            if isinstance(lines_val, list):
                lines += len(lines_val)
            tables_val = p.get("tables")
            if isinstance(tables_val, list):
                tables += len(tables_val)
            vectors_val = p.get("vectors")
            if isinstance(vectors_val, list):
                vectors += len(vectors_val)
            widgets_val = p.get("widgets")
            if isinstance(widgets_val, list):
                widgets += len(widgets_val)
        total = blocks + lines + tables + vectors + widgets
        if blocks > MAX_LAYOUT_BLOCKS:
            raise ValueError("Too many layout blocks")
        if lines > MAX_LAYOUT_LINES:
            raise ValueError("Too many layout lines")
        if tables > MAX_LAYOUT_TABLES:
            raise ValueError("Too many layout tables")
        if vectors > MAX_LAYOUT_VECTORS:
            raise ValueError("Too many layout vectors")
        if widgets > MAX_LAYOUT_WIDGETS:
            raise ValueError("Too many layout widgets")
        if total > MAX_LAYOUT_ELEMENTS:
            raise ValueError("Too many layout elements")
        return self


class LayoutRenderHtmlRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    layout_ir: LayoutIrWireModel = Field(validation_alias="layoutIr")
    original_pdf_base64: str | None = Field(default=None, validation_alias="originalPdfBase64")


class LayoutRenderHtmlResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    html: str
    reconstruction_reliable: bool = Field(
        default=True, serialization_alias="reconstructionReliable"
    )
    unreliable_reason: str | None = Field(default=None, serialization_alias="unreliableReason")


class LayoutRenderTypstRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    layout_ir: LayoutIrWireModel = Field(validation_alias="layoutIr")
    original_pdf_base64: str | None = Field(default=None, validation_alias="originalPdfBase64")
    mode: str = Field(default="exakt", description="exakt | semantisch")


class LayoutRenderTypstResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    typst: str
    reconstruction_reliable: bool = Field(
        default=True, serialization_alias="reconstructionReliable"
    )
    unreliable_reason: str | None = Field(default=None, serialization_alias="unreliableReason")


class LayoutCompareSummaryRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    layout_ir: LayoutIrWireModel = Field(validation_alias="layoutIr")
    original_pdf_base64: str = Field(validation_alias="originalPdfBase64")


class LayoutCompareSummaryResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    category: str
    ssim_floor: float = Field(serialization_alias="ssimFloor")
    page_count: int = Field(serialization_alias="pageCount")


class LayoutCompareMetricsRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    layout_ir: LayoutIrWireModel = Field(validation_alias="layoutIr")
    original_pdf_base64: str = Field(validation_alias="originalPdfBase64")
    page_numbers: list[int] = Field(validation_alias="pageNumbers", min_length=1)
    dpi: int = Field(default=100, ge=72, le=200)


class LayoutComparePageMetricModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    page_number: int = Field(serialization_alias="pageNumber")
    ssim: float | None = None
    ink_deviation: float | None = Field(default=None, serialization_alias="inkDeviation")
    page_reliable: bool = Field(serialization_alias="pageReliable")
    error_code: str | None = Field(default=None, serialization_alias="errorCode")


class LayoutCompareMetricsResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    category: str
    ssim_floor: float = Field(serialization_alias="ssimFloor")
    page_count: int = Field(serialization_alias="pageCount")
    pages: list[LayoutComparePageMetricModel]


class LayoutComparePageRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    layout_ir: LayoutIrWireModel = Field(validation_alias="layoutIr")
    original_pdf_base64: str = Field(validation_alias="originalPdfBase64")
    page_number: int = Field(validation_alias="pageNumber", ge=1)
    dpi: int = Field(default=100, ge=72, le=200)
    include_heatmap: bool = Field(default=False, validation_alias="includeHeatmap")


class LayoutComparePageResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    page_number: int = Field(serialization_alias="pageNumber")
    ssim: float | None = None
    ink_deviation: float | None = Field(default=None, serialization_alias="inkDeviation")
    ssim_floor: float = Field(serialization_alias="ssimFloor")
    page_reliable: bool = Field(serialization_alias="pageReliable")
    width_px: int = Field(serialization_alias="widthPx")
    height_px: int = Field(serialization_alias="heightPx")
    original_png_base64: str = Field(serialization_alias="originalPngBase64")
    reconstruction_png_base64: str = Field(serialization_alias="reconstructionPngBase64")
    heatmap_png_base64: str | None = Field(default=None, serialization_alias="heatmapPngBase64")
    error_code: str | None = Field(default=None, serialization_alias="errorCode")


class EmbeddingDensityStateModel(BaseModel):
    label_ids: list[str] = Field(default_factory=list)
    dim: int = 0
    temperature: float = 1.0
    class_bias: list[float] = Field(default_factory=list)
    novelty_threshold: float = 0.0
    coarse_ready: bool = Field(
        default=False,
        description=(
            "Coarse (0.99) auto-apply tier ready after >=528 certification blocks "
            "(~2112 unique labeled documents at the 25% certification split)."
        ),
    )
    fine_ready: dict[str, bool] = Field(
        default_factory=dict,
        description=(
            "Per-label fine (0.95) confirm tier readiness "
            "(~416 unique labeled documents per label at the 25% certification split)."
        ),
    )
    label_to_group: dict[str, str] = Field(default_factory=dict)
    log_priors: dict[str, float] = Field(default_factory=dict)
    class_stats: dict[str, dict[str, object]] = Field(default_factory=dict)
    coarse_thresholds: dict[str, dict[str, object]] = Field(default_factory=dict)
    fine_thresholds: dict[str, dict[str, object]] = Field(default_factory=dict)
    kernel: dict[str, object] = Field(default_factory=dict)


class EmbeddingDensityClassifyRequest(BaseModel):
    state: EmbeddingDensityStateModel
    vector: list[float] = Field(min_length=1)


class EmbeddingDensityClassifyResponse(BaseModel):
    decision_tier: str
    confidence: float
    label_id: str | None = None
    group_id: str | None = None
    reason: str
    log_px: float
    posterior: dict[str, float] = Field(default_factory=dict)
    confirm_label_id: str | None = None
    confirm_confidence: float = 0.0


class EmbeddingDensityCalibrateRequest(BaseModel):
    state: EmbeddingDensityStateModel
    vectors: list[list[float]] = Field(min_length=1)
    label_ids: list[str] = Field(min_length=1)
    document_ids: list[str] = Field(default_factory=list)
    delta: float = 0.05


class EmbeddingDensityCalibrateResponse(BaseModel):
    state: EmbeddingDensityStateModel
    metrics: dict[str, float] = Field(default_factory=dict)


class EmbeddingDensityCorrectionRequest(BaseModel):
    state: EmbeddingDensityStateModel
    vector: list[float] = Field(min_length=1)
    target_label_id: str
    strength: float = 4.0


class EmbeddingDensityCorrectionResponse(BaseModel):
    state: EmbeddingDensityStateModel


class EmbeddingDensityTrainRequest(BaseModel):
    label_ids: list[str] = Field(min_length=1)
    vectors: list[list[float]] = Field(min_length=1)
    example_label_ids: list[str] = Field(min_length=1)
    unlabeled_vectors: list[list[float]] = Field(default_factory=list)


class EmbeddingDensityTrainResponse(BaseModel):
    state: EmbeddingDensityStateModel


class CeLabelPropagationRequest(BaseModel):
    label_name: str = Field(min_length=1)
    passage_vectors: list[list[float]] = Field(min_length=1)
    passage_texts: list[str] = Field(default_factory=list)
    seed_document_indices: list[int] = Field(default_factory=list)
    positive_document_indices: list[int] = Field(default_factory=list)
    calibration_document_indices: list[int] = Field(default_factory=list)
    auto_assign: LabelAutoAssignPreset = "normal"
    suggestions: LabelSuggestionPreset = "normal"


class CeLabelPropagationScore(BaseModel):
    document_index: int
    score: float
    tier: str


class CeLabelPropagationResponse(BaseModel):
    scores: list[CeLabelPropagationScore]


class LabelSetPaperBlock(BaseModel):
    text: str
    page: int = 1
    x: float
    y: float
    width: float
    height: float


class LabelSetPaper(BaseModel):
    document_id: str
    page_ratio: float = Field(gt=0.0, allow_inf_nan=False)
    page_count: int = Field(ge=1)
    blocks: list[LabelSetPaperBlock] = Field(max_length=2000)


class MatchableLabel(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=2000)


class MatchableLabelSet(BaseModel):
    id: str
    labels: list[MatchableLabel] = Field(min_length=1, max_length=100)


class LabelSetMatchRequest(BaseModel):
    documents: list[LabelSetPaper] = Field(max_length=100)
    label_sets: list[MatchableLabelSet] = Field(max_length=100)


class LabelSetMatch(BaseModel):
    document_id: str
    set_id: str
    label: str
    probability: float


class LabelSetMatchResponse(BaseModel):
    matches: list[LabelSetMatch]


class CeFieldDiscoveryBlock(BaseModel):
    text: str
    page: int = 1
    x: float = 0.0
    y: float = 0.0
    width: float = 1.0
    height: float = 1.0


class CeFieldDiscoveryDocument(BaseModel):
    document_id: str
    blocks: list[CeFieldDiscoveryBlock]


class CeFieldDiscoveryRequest(BaseModel):
    label_confidence: float = Field(ge=0.0, le=1.0)
    documents: list[CeFieldDiscoveryDocument] = Field(min_length=1)


class CeDiscoveredField(BaseModel):
    field_key: str
    display_name: str
    confidence: float
    kind: str


class CeFieldDiscoveryResponse(BaseModel):
    fields: list[CeDiscoveredField]


class CeMissingLabelWord(BaseModel):
    text: str
    box: list[float] = Field(min_length=4, max_length=4)


class CeMissingLabelCorpusDocument(BaseModel):
    document_index: int = Field(ge=0)
    embedding: list[float] = Field(min_length=1)
    tag_ids: list[str] = Field(default_factory=list)
    text: str = ""


class CeMissingLabelRequest(BaseModel):
    target_document_index: int = Field(ge=0)
    assigned_tag_ids: list[str] = Field(default_factory=list)
    corpus: list[CeMissingLabelCorpusDocument] = Field(min_length=1)
    labeled_document_indices: list[int] = Field(default_factory=list)


class CeMissingLabelResponse(BaseModel):
    score: float
    show: bool


class CeMissingLabelBatchTarget(BaseModel):
    target_document_index: int = Field(ge=0)
    assigned_tag_ids: list[str] = Field(default_factory=list)


class CeMissingLabelBatchRequest(BaseModel):
    targets: list[CeMissingLabelBatchTarget] = Field(min_length=1, max_length=32)
    corpus: list[CeMissingLabelCorpusDocument] = Field(min_length=1)
    labeled_document_indices: list[int] = Field(default_factory=list)


class CeMissingLabelBatchResult(BaseModel):
    target_document_index: int
    score: float
    show: bool


class CeMissingLabelBatchResponse(BaseModel):
    results: list[CeMissingLabelBatchResult]


class CeNewLabelSignalRequest(BaseModel):
    target_document_indices: list[int] = Field(min_length=1, max_length=256)
    corpus: list[CeMissingLabelCorpusDocument] = Field(min_length=1)


class CeNewLabelSignalResult(BaseModel):
    document_index: int
    score: float
    show: bool


class CeNewLabelSignalResponse(BaseModel):
    results: list[CeNewLabelSignalResult]


class SmartDuplicatePeerModel(BaseModel):
    document_id: str = Field(min_length=1, validation_alias="documentId")
    lines: list[str]


class SmartDuplicatesDetectRequest(BaseModel):
    focus_document_id: str = Field(min_length=1, validation_alias="focusDocumentId")
    focus_lines: list[str] = Field(validation_alias="focusLines")
    peers: list[SmartDuplicatePeerModel]


class SmartDuplicateCandidateModel(BaseModel):
    document_id: str = Field(serialization_alias="documentId")
    similarity: float


class SmartDuplicatesDetectResponse(BaseModel):
    candidates: list[SmartDuplicateCandidateModel]


ExtractRequest.model_rebuild()
