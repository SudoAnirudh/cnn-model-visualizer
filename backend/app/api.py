from fastapi import APIRouter, UploadFile, File, HTTPException
from app.models import ModelWrapper
from typing import List

router = APIRouter()

# Simple valid model list with metadata
MODELS_METADATA = [
    {"id": "lenet", "name": "LeNet-5", "year": 1998, "description": "Classic CNN for digit recognition"},
    {"id": "alexnet", "name": "AlexNet", "year": 2012, "description": "Deep CNN that won ImageNet 2012"},
    {"id": "vgg16", "name": "VGG-16", "year": 2014, "description": "Very Deep Convolutional Networks"},
    {"id": "resnet18", "name": "ResNet-18", "year": 2015, "description": "Residual Learning Framework"},
    {"id": "mobilenet_v2", "name": "MobileNetV2", "year": 2018, "description": "Efficient architecture for mobile"}
]

# Cache loaded models to avoid reloading (simple in-memory cache)
# Note: In production, consider memory limits.
loaded_models = {}

def get_model(model_name: str):
    if model_name not in loaded_models:
        try:
            loaded_models[model_name] = ModelWrapper(model_name)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
    return loaded_models[model_name]

@router.get("/models")
async def list_models():
    """Return available models and their evolution metadata"""
    return MODELS_METADATA

@router.post("/predict/{model_name}")
async def predict(model_name: str, file: UploadFile = File(...)):
    """Run inference on an uploaded image and return layer activations"""
    if not any(m['id'] == model_name for m in MODELS_METADATA):
         raise HTTPException(status_code=404, detail="Model not found")
    
    model = get_model(model_name)
    image_bytes = await file.read()
    
    try:
        print(f"Processing image for model {model_name}...")
        result = model.predict(image_bytes)
        print("Prediction successful")
        return result
    except Exception as e:
        print(f"Error during prediction: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")
