use axum::{
    extract::State,
    http::StatusCode,
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::net::SocketAddr;
use std::sync::Arc;
use tokio::sync::Mutex;
use tower_http::cors::CorsLayer;
use tower_http::trace::TraceLayer;
use tracing_subscriber;
use uuid::Uuid;

/// Application state
#[derive(Clone)]
struct AppState {
    payments: Arc<Mutex<Vec<Payment>>>,
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt::init();
    dotenv::dotenv().ok();

    let state = AppState {
        payments: Arc::new(Mutex::new(Vec::new())),
    };

    let backend_port: u16 = std::env::var("BACKEND_PORT")
        .unwrap_or_else(|_| "{{ backend_port }}".to_string())
        .parse()
        .unwrap_or(3000);

    let app = Router::new()
        .route("/api/health", get(health_check))
        .route("/api/payments", post(create_payment).get(list_payments))
        .route("/api/payments/:id", get(get_payment))
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], backend_port));
    tracing::info!("Backend server running on {}", addr);

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .unwrap();

    axum::serve(listener, app).await.unwrap();
}

async fn health_check() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "healthy".to_string(),
        service: "x402-fullstack-api".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
    })
}

async fn create_payment(
    State(state): State<AppState>,
    Json(req): Json<CreatePaymentRequest>,
) -> impl IntoResponse {
    let payment = Payment {
        id: Uuid::new_v4(),
        amount: req.amount,
        description: req.description,
        status: "pending".to_string(),
        created_at: chrono::Utc::now(),
    };

    let mut payments = state.payments.lock().await;
    payments.push(payment.clone());

    (StatusCode::CREATED, Json(payment))
}

async fn list_payments(State(state): State<AppState>) -> impl IntoResponse {
    let payments = state.payments.lock().await;
    Json(payments.clone())
}

async fn get_payment(
    State(state): State<AppState>,
    axum::extract::Path(id): axum::extract::Path<Uuid>,
) -> impl IntoResponse {
    let payments = state.payments.lock().await;
    match payments.iter().find(|p| p.id == id) {
        Some(payment) => (StatusCode::OK, Json(serde_json::to_value(payment).unwrap())),
        None => (
            StatusCode::NOT_FOUND,
            Json(json!({"error": "Payment not found"})),
        ),
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
struct Payment {
    id: Uuid,
    amount: i32,
    description: String,
    status: String,
    created_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Deserialize)]
struct CreatePaymentRequest {
    amount: i32,
    description: String,
}

#[derive(Serialize)]
struct HealthResponse {
    status: String,
    service: String,
    version: String,
}
