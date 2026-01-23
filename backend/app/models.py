import torch
import torch.nn as nn
from torchvision import models, transforms
import io
from PIL import Image
import base64
import numpy as np

class ModelWrapper:
    def __init__(self, model_name):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model_name = model_name
        self.model = self._load_model(model_name)
        self.model.to(self.device).eval()
        self.transform = transforms.Compose([
            transforms.Resize(256),
            transforms.CenterCrop(224),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ])
        self.layer_outputs = {}
        self.hooks = []

    def _load_model(self, name):
        if name == "alexnet":
            return models.alexnet(weights=models.AlexNet_Weights.DEFAULT)
        elif name == "vgg16":
            return models.vgg16(weights=models.VGG16_Weights.DEFAULT)
        elif name == "resnet18":
            return models.resnet18(weights=models.ResNet18_Weights.DEFAULT)
        elif name == "mobilenet_v2":
            return models.mobilenet_v2(weights=models.MobileNet_V2_Weights.DEFAULT)
        else:
            raise ValueError(f"Model {name} not supported")

    def _hook_fn(self, name):
        def hook(module, input, output):
            # Store only metadata or small summary to avoid memory explosion
            # For visualization, we might need a few feature maps
            if isinstance(output, torch.Tensor):
                self.layer_outputs[name] = output.detach().cpu()
        return hook

    def register_hooks(self):
        self.layer_outputs = {}
        self.hooks = []
        # Filter for layers we want to visualize
        for name, layer in self.model.named_modules():
            # Skip container modules, focus on functional layers
            if isinstance(layer, (nn.Conv2d, nn.MaxPool2d, nn.AdaptiveAvgPool2d, nn.Linear, nn.ReLU)):
                handle = layer.register_forward_hook(self._hook_fn(name))
                self.hooks.append(handle)

    def process_image(self, image_bytes):
        image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
        return self.transform(image).unsqueeze(0)

    def predict(self, image_bytes):
        img_tensor = self.process_image(image_bytes)
        self.register_hooks()
        
        with torch.no_grad():
            output = self.model(img_tensor.to(self.device))
            probabilities = torch.nn.functional.softmax(output[0], dim=0)
        
        # Cleanup
        for h in self.hooks:
            h.remove()
        
        # Process layer outputs for frontend
        visualization_data = []
        for layer_name, tensor in self.layer_outputs.items():
            # Check tensor shape
            if len(tensor.shape) == 4: # (B, C, H, W)
                 c, h, w = tensor.shape[1], tensor.shape[2], tensor.shape[3]
                 
                 # Create a visual representation (take mean across channels or first channel)
                 # Normalize to 0-255
                 feature_map = tensor[0].mean(dim=0) # (H, W)
                 feature_map = feature_map - feature_map.min()
                 feature_map = feature_map / (feature_map.max() + 1e-9) * 255
                 feature_map = feature_map.byte().numpy()
                 
                 img = Image.fromarray(feature_map, mode='L')
                 img = img.resize((max(w, 64), max(h, 64)), resample=Image.NEAREST) # Resize for visibility
                 
                 buffered = io.BytesIO()
                 img.save(buffered, format="PNG")
                 img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")
                 
                 visualization_data.append({
                     "layer_name": layer_name,
                     "type": "conv/pool",
                     "shape": [c, h, w],
                     "image": f"data:image/png;base64,{img_str}",
                     "stats": {
                         "min": float(tensor.min()),
                         "max": float(tensor.max()),
                         "mean": float(tensor.mean())
                     }
                 })

        # Get top 5 predictions
        top5_prob, top5_catid = torch.topk(probabilities, 5)
        
        predictions = []
        # Using ImageNet 1k classes (could load labels separately, for now just returning IDs)
        for i in range(top5_prob.size(0)):
            predictions.append({
                "class_id": int(top5_catid[i]),
                "confidence": float(top5_prob[i])
            })

        return {
            "model": self.model_name,
            "predictions": predictions,
            "layers": visualization_data
        }
