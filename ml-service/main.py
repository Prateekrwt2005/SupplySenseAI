import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from dotenv import load_dotenv

load_dotenv()

from ml_pipeline import ml_pipeline_service

app = FastAPI(
    title="SupplySenseAI - Python ML & AI Microservice",
    description="Machine Learning, SHAP Explainability, Demand Forecasting, and Optimization for Supply Chains",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AnalyzeRequest(BaseModel):
    supplier_id: str
    product_id: str

class PredictRiskRequest(BaseModel):
    supplier_id: Optional[str] = None
    product_id: Optional[str] = None
    custom_features: Optional[Dict[str, float]] = None

class ForecastRequest(BaseModel):
    product_id: str
    horizon_days: Optional[int] = 14

class ExplainRiskRequest(BaseModel):
    supplier_id: Optional[str] = None
    product_id: Optional[str] = None
    custom_features: Optional[Dict[str, float]] = None

class RecommendationRequest(BaseModel):
    supplier_id: str
    product_id: str

class ExplanationRequest(BaseModel):
    supplier_id: str
    product_id: str

class CorridorAnalyzeRequest(BaseModel):
    supplier_name: str
    item_name: str
    origin: str
    destination: str
    transport_mode: Optional[str] = "Maritime"
    current_stock: Optional[int] = 450
    scheduled_days: Optional[int] = 14
    order_quantity: Optional[int] = 4

class CopilotRequest(BaseModel):
    question: str
    context: Optional[Dict[str, Any]] = None

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "SupplySenseAI ML Microservice",
        "model_type": ml_pipeline_service.model_type,
        "data_source": ml_pipeline_service.data_source,
        "shap_ready": ml_pipeline_service.explainer is not None,
        "groq_configured": bool(os.environ.get("GROQ_API_KEY")),
        "dataco_model_loaded": ml_pipeline_service.dataco_model_bundle is not None,
        "evaluation_results_available": ml_pipeline_service.evaluation_results is not None,
    }

@app.get("/model-report")
def model_report():
    """
    Returns the full evaluation results from the DataCo research pipeline.
    Includes: dataset metadata, chronological split info, per-model metrics
    (accuracy, precision, recall, F1, ROC-AUC, PR-AUC, confusion matrix),
    selected model, and demand forecast MAE/RMSE.
    """
    if ml_pipeline_service.evaluation_results:
        return ml_pipeline_service.evaluation_results

    # Try loading from disk directly
    try:
        from dataco_pipeline import load_evaluation_results
        results = load_evaluation_results()
        if results:
            return results
    except Exception:
        pass

    return {
        "status": "not_available",
        "message": "DataCo model evaluation results not yet generated. Run: python dataco_pipeline.py",
        "data_source": ml_pipeline_service.data_source,
        "model_type": ml_pipeline_service.model_type,
    }

@app.get("/data-source")
def data_source_info():
    """Returns dataset provenance metadata for the active model."""
    return {
        "active_model": ml_pipeline_service.model_type,
        "data_source": ml_pipeline_service.data_source,
        "dataco_loaded": ml_pipeline_service.dataco_model_bundle is not None,
        "dataset_citation": "DataCo Smart Supply Chain for Big Data Analysis. Konstantinos Ferreira, Laila Messias, Jose Brito. Mendeley Data, 2019.",
        "dataset_rows": 180519,
        "dataset_date_range": "January 2015 - September 2017",
        "split_method": "Chronological 80% train / 20% test",
        "target_variable": "Late_delivery_risk (binary)",
        "leakage_free": True,
        "synthetic_ui_data": "Supplier/product display data (SUP001-SUP008, P001-P006) is synthetic demo data, clearly labeled",
    }

@app.get("/suppliers")
def get_suppliers():
    return ml_pipeline_service.raw_data["suppliers"]

@app.post("/suppliers")
def add_supplier(payload: dict):
    sup_id = payload.get("supplier_id") or f"SUP{len(ml_pipeline_service.raw_data['suppliers'])+1:03d}"
    new_sup = {
        "supplier_id": sup_id,
        "supplier_name": payload.get("supplier_name", "New Supplier"),
        "reliability": float(payload.get("reliability", 0.85)),
        "average_lead_time": float(payload.get("average_lead_time", 15)),
        "lead_time_variance": float(payload.get("lead_time_variance", 2.5)),
        "delay_rate": float(payload.get("delay_rate", 0.15)),
        "defect_rate": float(payload.get("defect_rate", 0.015)),
        "capacity": int(payload.get("capacity", 50000)),
        "cost_index": float(payload.get("cost_index", 1.0)),
        "location": payload.get("location", "Global"),
        "country_risk": float(payload.get("country_risk", 0.3)),
        "tier": payload.get("tier", "Tier 1"),
        "active_contracts": int(payload.get("active_contracts", 2))
    }
    ml_pipeline_service.raw_data["suppliers"].append(new_sup)
    return {"status": "success", "supplier": new_sup}

@app.get("/products")
def get_products():
    return ml_pipeline_service.raw_data["products"]

@app.post("/products")
def add_product(payload: dict):
    prod_id = payload.get("product_id") or f"P{len(ml_pipeline_service.raw_data['products'])+1:03d}"
    new_prod = {
        "product_id": prod_id,
        "product_name": payload.get("product_name", "New Component"),
        "category": payload.get("category", "General"),
        "criticality": payload.get("criticality", "Medium"),
        "unit_cost": float(payload.get("unit_cost", 150.0)),
        "lead_time_days": float(payload.get("lead_time_days", 14)),
        "primary_supplier_id": payload.get("primary_supplier_id", "SUP001"),
        "backup_supplier_id": payload.get("backup_supplier_id", "SUP002")
    }
    ml_pipeline_service.raw_data["products"].append(new_prod)
    return {"status": "success", "product": new_prod}

@app.get("/inventory")
def get_inventory():
    return ml_pipeline_service.raw_data["inventory"]

@app.get("/shipments")
def get_shipments():
    return ml_pipeline_service.raw_data["shipments"]

@app.get("/external-risks")
def get_external_risks():
    return ml_pipeline_service.raw_data["external_risks"]

@app.get("/summary")
def get_summary():
    suppliers = ml_pipeline_service.raw_data["suppliers"]
    inventory = ml_pipeline_service.raw_data["inventory"]
    shipments = ml_pipeline_service.raw_data["shipments"]
    
    total_suppliers = len(suppliers)
    at_risk_suppliers = sum(1 for s in suppliers if s.get("delay_rate", 0) > 0.25 or s.get("reliability", 1) < 0.7)
    critical_disruptions = sum(1 for s in shipments if s.get("status") in ["Delayed", "Severely Delayed"])
    
    inventory_at_risk_count = sum(1 for i in inventory if i.get("stockout_risk") in ["High", "Critical"])
    inventory_risk_pct = int(round((inventory_at_risk_count / len(inventory)) * 100)) if inventory else 0

    return {
        "total_suppliers": total_suppliers,
        "at_risk_suppliers": at_risk_suppliers,
        "critical_disruptions": critical_disruptions,
        "inventory_risk_percentage": inventory_risk_pct,
        "active_shipments_count": len(shipments),
        "external_threat_level": "Elevated",
        "recent_alerts": [
            {
                "id": "ALT-101",
                "severity": "CRITICAL",
                "entity": "Supplier SUP001 (Global Components Ltd.)",
                "message": "86% Disruption risk probability flagged by XGBoost model due to delivery delays.",
                "timestamp": "10 mins ago"
            },
            {
                "id": "ALT-102",
                "severity": "HIGH",
                "entity": "Product P001 (Industrial Controller X1)",
                "message": "Low inventory coverage (6.2 days) vs surging 14-day demand forecast.",
                "timestamp": "25 mins ago"
            },
            {
                "id": "ALT-103",
                "severity": "MEDIUM",
                "entity": "Transit Lane SHP-8091 (Shenzhen -> Chicago)",
                "message": "Pacific route risk elevated (82%) with port congestion delays.",
                "timestamp": "1 hour ago"
            },
            {
                "id": "ALT-104",
                "severity": "MEDIUM",
                "entity": "Supplier SUP006 (Pacific Logistics & Assemblies)",
                "message": "Lead time variance (8.0d) exceeded operational buffer limit.",
                "timestamp": "3 hours ago"
            }
        ]
    }

@app.post("/predict-risk")
def predict_risk(req: PredictRiskRequest):
    if req.custom_features:
        features = req.custom_features
    elif req.supplier_id and req.product_id:
        features = ml_pipeline_service.get_features_for_supplier_product(req.supplier_id, req.product_id)
    else:
        features = ml_pipeline_service.get_features_for_supplier_product("SUP001", "P001")
    
    result = ml_pipeline_service.predict_risk(features)
    return {
        "features": features,
        "prediction": result
    }

@app.post("/explain-risk")
def explain_risk(req: ExplainRiskRequest):
    if req.custom_features:
        features = req.custom_features
    elif req.supplier_id and req.product_id:
        features = ml_pipeline_service.get_features_for_supplier_product(req.supplier_id, req.product_id)
    else:
        features = ml_pipeline_service.get_features_for_supplier_product("SUP001", "P001")
    
    return ml_pipeline_service.explain_with_shap(features)

@app.post("/forecast")
def forecast(req: ForecastRequest):
    return ml_pipeline_service.forecast_demand(req.product_id, req.horizon_days or 14)

@app.post("/recommend")
def recommend(req: RecommendationRequest):
    features = ml_pipeline_service.get_features_for_supplier_product(req.supplier_id, req.product_id)
    risk = ml_pipeline_service.predict_risk(features)
    shap_exp = ml_pipeline_service.explain_with_shap(features)
    forecast_res = ml_pipeline_service.forecast_demand(req.product_id, 14)
    return ml_pipeline_service.generate_recommendations(req.supplier_id, req.product_id, risk, shap_exp, forecast_res)

@app.post("/explanation")
def explanation(req: ExplanationRequest):
    features = ml_pipeline_service.get_features_for_supplier_product(req.supplier_id, req.product_id)
    risk = ml_pipeline_service.predict_risk(features)
    shap_exp = ml_pipeline_service.explain_with_shap(features)
    forecast_res = ml_pipeline_service.forecast_demand(req.product_id, 14)
    recs = ml_pipeline_service.generate_recommendations(req.supplier_id, req.product_id, risk, shap_exp, forecast_res)
    return ml_pipeline_service.generate_llm_insights(req.supplier_id, req.product_id, risk, shap_exp, forecast_res, recs)

@app.post("/analyze")
def analyze(req: AnalyzeRequest):
    """
    Main orchestrator endpoint that executes the complete AI/ML pipeline:
    Node -> FastAPI -> Feature Engineering -> Random Forest -> SHAP -> Forecast -> Recommendations -> Groq/LLM
    """
    return ml_pipeline_service.run_full_analysis(req.supplier_id, req.product_id)

@app.post("/analyze-corridor")
def analyze_corridor(req: CorridorAnalyzeRequest):
    """
    Autonomous corridor & threat assessment using Groq Llama-3.3 + Random Forest.
    Users only provide supplier name, supply item, origin, destination, and mode;
    the AI/ML engine infers geopolitical, weather, disaster, and route risks automatically.
    """
    import json
    groq_api_key = os.environ.get("GROQ_API_KEY", "").strip()
    corridor_intel = None

    if groq_api_key:
        try:
            from groq import Groq
            client = Groq(api_key=groq_api_key)
            prompt = f"""
Analyze the global supply chain corridor from "{req.origin}" to "{req.destination}" transporting "{req.item_name}" via "{req.transport_mode}" for supplier "{req.supplier_name}".
Evaluate current real-world geopolitical stability, border/maritime chokepoints, severe weather/climate risks, port congestion, and conflict/attack exposure.

Return ONLY valid JSON with these exact keys:
{{
  "transit_corridor": "concise name of the real geographic corridor",
  "hazard_factor": "concise summary of the primary weather, geopolitical, disaster, or congestion risk (or 'Normal Corridor Operations' if low risk)",
  "route_risk": float between 0.05 and 0.95,
  "country_risk": float between 0.05 and 0.95,
  "delay_rate": float between 0.04 and 0.55,
  "reliability": float between 0.45 and 0.98,
  "average_lead_time": integer days (between 3 and 45),
  "lead_time_variance": float days (between 0.5 and 9.0),
  "recommended_action": "specific 1-2 sentence optimization directive (e.g., reroute, modal shift, or safety buffer)",
  "alternate_route": "best alternate route or transport mode to reduce risk"
}}
"""
            resp = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": "You are a global supply chain risk intelligence engine. Output strictly valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2,
                max_tokens=450
            )
            content = resp.choices[0].message.content.strip()
            if "```" in content:
                content = content.split("```")[1].replace("json", "").strip()
            corridor_intel = json.loads(content)
            corridor_intel["intelligence_source"] = "Groq Llama-3.3-70b-versatile (Live Corridor Analysis)"
        except Exception as e:
            print(f"Groq corridor analysis fallback: {e}")

    if not corridor_intel:
        # Algorithmic regional fallback when GROQ_API_KEY is absent
        combined = f"{req.origin} {req.destination}".lower()
        is_air = "air" in (req.transport_mode or "").lower()
        high_risk_zones = ["red sea", "yemen", "afghanistan", "kabul", "myanmar", "yangon", "ukraine", "russia", "sudan", "syria", "taiwan", "shenzhen", "iran", "hormuz"]
        med_risk_zones = ["south africa", "durban", "cape town", "johannesburg", "india", "mumbai", "pune", "brazil", "panama", "china", "shanghai", "malaysia", "indonesia"]
        is_high = any(z in combined for z in high_risk_zones)
        is_med = any(z in combined for z in med_risk_zones)

        route_risk = 0.78 if is_high else (0.52 if is_med else 0.22)
        if is_air:
            route_risk = max(0.12, round(route_risk * 0.55, 2))
        delay_rate = 0.36 if is_high else (0.21 if is_med else 0.09)
        if is_air:
            delay_rate = max(0.05, round(delay_rate * 0.6, 2))
        reliability = round(1.0 - delay_rate, 2)
        lead_time = 4 if is_air else (26 if is_high else (18 if is_med else 11))

        hazard = "Active geopolitical border/corridor friction & transit chokepoint delays" if is_high else (
            "Port berth congestion & seasonal weather variability" if is_med else "Normal Corridor Operations"
        )
        corridor_intel = {
            "transit_corridor": f"{req.origin} → {req.destination} ({req.transport_mode})",
            "hazard_factor": hazard,
            "route_risk": route_risk,
            "country_risk": 0.65 if is_high else (0.35 if is_med else 0.15),
            "delay_rate": delay_rate,
            "reliability": reliability,
            "average_lead_time": lead_time,
            "lead_time_variance": round(lead_time * 0.22, 1),
            "recommended_action": f"Maintain 14-day safety buffer for {req.item_name} and evaluate {'expedited air bridge' if not is_air else 'dual-hub sourcing'} between {req.origin} and {req.destination}.",
            "alternate_route": f"Air Freight Express ({req.origin} → {req.destination})" if not is_air else f"Regional Rail/Hub Bypass",
            "intelligence_source": "SupplySenseAI Corridor Risk Engine (Groq Fallback)"
        }

    # Evaluate Random Forest prediction using ml_pipeline_service
    features = {
        "supplier_reliability": float(corridor_intel["reliability"]),
        "delay_rate": float(corridor_intel["delay_rate"]),
        "average_lead_time": float(corridor_intel["average_lead_time"]),
        "lead_time_variance": float(corridor_intel["lead_time_variance"]),
        "defect_rate": 0.015,
        "inventory_days": round((req.current_stock or 450) / 45.0, 1),
        "demand_growth": 0.15,
        "route_risk": float(corridor_intel["route_risk"]),
        "weather_risk": float(corridor_intel["country_risk"]) * 0.85,
        "transport_risk": float(corridor_intel["route_risk"]) * 0.95,
        "country_risk": float(corridor_intel["country_risk"]),
    }
    prediction = ml_pipeline_service.predict_risk(features)
    shap_exp = ml_pipeline_service.explain_with_shap(features)

    return {
        "status": "success",
        "corridor_intelligence": corridor_intel,
        "prediction": prediction,
        "shap_explanation": shap_exp
    }

@app.post("/copilot")
def copilot_chat(req: CopilotRequest):
    """
    Live Supply Chain Copilot backed by Groq Llama-3.3 and actual ML/SHAP outputs.
    """
    ctx = req.context or {}
    groq_api_key = os.environ.get("GROQ_API_KEY", "").strip()

    if groq_api_key:
        try:
            from groq import Groq
            client = Groq(api_key=groq_api_key)
            prompt = f"""
You are the SupplySense AI Executive Copilot. Answer the user's question directly using the live ML (Random Forest), TreeSHAP, route, and inventory telemetry below. Be concise, specific, actionable, and transparent about simulated vs DataCo benchmark data.

Active Context:
{ctx}

User Question:
{req.question}
"""
            resp = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": "You are an expert Supply Chain Risk & Operations Copilot. Always base your answers on the provided ML predictions, SHAP drivers, route telemetry, and active disruptions. Never invent fake numbers."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.25,
                max_tokens=550
            )
            return {
                "answer": resp.choices[0].message.content.strip(),
                "source": "Groq Llama-3.3-70b-versatile (Live ML Context)"
            }
        except Exception as e:
            print(f"Groq copilot error: {e}")

    # Dynamic data-driven fallback if GROQ_API_KEY is not configured
    sup = ctx.get("supplier", {})
    prod = ctx.get("product", {})
    risk = ctx.get("risk_assessment", {})
    shap = ctx.get("shap_drivers", [])
    top_driver = shap[0] if shap else {}
    return {
        "answer": (
            f"Based on the Random Forest evaluation for {sup.get('supplier_name', 'the selected supplier')} "
            f"shipping {prod.get('product_name', 'the target item')} from {sup.get('location', 'origin')} to "
            f"{sup.get('destination', 'destination')}: Disruption probability is {risk.get('risk_score', 'N/A')}% "
            f"({risk.get('risk_level', 'Unknown')} risk). Primary TreeSHAP driver: {top_driver.get('feature', 'Shipping Mode')} "
            f"[{top_driver.get('current_value', '')}]. Detected corridor factor: {sup.get('hazard_factor', 'Standard monitoring')}. "
            f"Recommended action: {ctx.get('strategic_recommendation', 'Review alternate routing and safety stock buffers.')}"
        ),
        "source": "Random Forest + TreeSHAP Synthesis (Groq Offline Fallback)"
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)

