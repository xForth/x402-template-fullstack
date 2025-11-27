# Build stage
FROM rust:latest as builder

WORKDIR /app

COPY Cargo.toml Cargo.lock ./
COPY src ./src

RUN cargo build --release

# Runtime stage
FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder /app/target/release/{{ project_name }}-backend .

EXPOSE {{ backend_port }}

ENV BACKEND_PORT={{ backend_port }}
ENV RUST_LOG=info

HEALTHCHECK --interval=5s --timeout=3s --retries=3 \
    CMD curl -f http://localhost:{{ backend_port }}/api/health || exit 1

CMD ["./{{ project_name }}-backend"]
