FROM --platform=$BUILDPLATFORM golang:1.26.12-bookworm@sha256:3b99e9aac875be108f84977411858dff8155b1ee26f154a4c025139f7b3353ff AS build
WORKDIR /src
COPY apps/sftp-ingest/go.mod apps/sftp-ingest/go.sum ./
RUN go mod download
COPY apps/sftp-ingest/ ./
ARG TARGETOS=linux
ARG TARGETARCH
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -ldflags="-s -w" -o /out/sftp-ingest ./cmd/sftp-ingest

FROM alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
RUN apk add --no-cache ca-certificates curl
WORKDIR /app
COPY --from=build /out/sftp-ingest /app/sftp-ingest
RUN adduser -D -u 65532 -g '' appuser && chown -R appuser:appuser /app
USER 65532:65532
EXPOSE 2222 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD curl -sf http://127.0.0.1:8080/health || exit 1
ENTRYPOINT ["/app/sftp-ingest"]
