import os
import shutil
import glob
import cv2
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim
from torchvision import datasets, models, transforms
from torch.utils.data import DataLoader
from PIL import Image
import matplotlib.pyplot as plt

# ==========================================
# 1. CONFIGURATION
# ==========================================
USER_IMAGES_DIR = "/kaggle/input/original-fruits/Orignal Fruits/" 
KAGGLE_DATASET_DIR = "/kaggle/input/fruits/fruits-360_original-size"
WORK_DIR = "/kaggle/working/dataset_final"
MODEL_SAVE_PATH = "hybrid_fruit_model.pt"

# Hyperparameters
BATCH_SIZE = 32
EPOCHS = 6
LEARNING_RATE = 0.0005
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

print(f"Using Device: {DEVICE}")

# ==========================================
# 2. DATA PREPARATION
# ==========================================
def prepare_dataset():
    if os.path.exists(WORK_DIR): shutil.rmtree(WORK_DIR)
    os.makedirs(WORK_DIR)

    # --- A. Background (Menu Board Only) ---
    print("\n[1/3] Mining Background...")
    bg_dir = os.path.join(WORK_DIR, "Background")
    os.makedirs(bg_dir, exist_ok=True)
    
    user_imgs = glob.glob(os.path.join(USER_IMAGES_DIR, "*.*"))
    bg_count = 0
    for img_path in user_imgs:
        img = cv2.imread(img_path)
        if img is None: continue
        h, w, _ = img.shape
        # Top 20% only
        menu_area = img[0:int(h*0.20), :] 
        sh, sw, _ = menu_area.shape
        for y in range(0, sh-80, 40):
            for x in range(0, sw-80, 40):
                tile = menu_area[y:y+100, x:x+100]
                if tile.shape[0] > 0:
                    cv2.imwrite(os.path.join(bg_dir, f"bg_{bg_count}.jpg"), tile)
                    bg_count += 1

    # --- B. Fruits ---
    print("\n[2/3] Importing Kaggle Fruits...")
    fruits = ["Apple", "Orange"]
    for f in fruits:
        os.makedirs(os.path.join(WORK_DIR, f), exist_ok=True)
        
    TARGET_COUNT = 500
    for root, dirs, files in os.walk(KAGGLE_DATASET_DIR):
        folder_name = os.path.basename(root)
        for target in fruits:
            if target.lower() in folder_name.lower():
                curr = len(os.listdir(os.path.join(WORK_DIR, target)))
                if curr >= TARGET_COUNT: continue
                images = [x for x in files if x.lower().endswith(('.jpg', '.png'))]
                import random
                random.shuffle(images)
                for img in images:
                    if curr >= TARGET_COUNT: break
                    shutil.copy(os.path.join(root, img), os.path.join(WORK_DIR, target, f"{curr}.jpg"))
                    curr += 1
                    
    print(f"   -> Data Stats: {[(c, len(os.listdir(os.path.join(WORK_DIR, c)))) for c in os.listdir(WORK_DIR)]}")

prepare_dataset()

# ==========================================
# 3. TRAIN MODEL
# ==========================================
print("\n[3/3] Training Model...")

data_transforms = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.RandomHorizontalFlip(),
    # HEAVY Color Jitter to fight the purple light
    transforms.ColorJitter(brightness=0.4, contrast=0.4, saturation=0.4, hue=0.1),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])

train_dataset = datasets.ImageFolder(WORK_DIR, transform=data_transforms)
train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True, num_workers=2)
class_names = train_dataset.classes # ['Apple', 'Background', 'Orange']

model = models.mobilenet_v3_small(pretrained=True)
model.classifier[3] = nn.Linear(model.classifier[3].in_features, len(class_names))
model = model.to(DEVICE)

criterion = nn.CrossEntropyLoss()
optimizer = optim.Adam(model.parameters(), lr=LEARNING_RATE)

for epoch in range(EPOCHS):
    model.train()
    running_loss = 0.0
    correct = 0
    total = 0
    for inputs, labels in train_loader:
        inputs, labels = inputs.to(DEVICE), labels.to(DEVICE)
        optimizer.zero_grad()
        outputs = model(inputs)
        loss = criterion(outputs, labels)
        loss.backward()
        optimizer.step()
        running_loss += loss.item()
        _, predicted = torch.max(outputs.data, 1)
        total += labels.size(0)
        correct += (predicted == labels).sum().item()
    print(f"Epoch {epoch+1}/{EPOCHS} | Acc: {100 * correct / total:.2f}%")

# ==========================================
# 4. HYBRID INFERENCE (AI + COLOR LOGIC)
# ==========================================
def check_color(image_tile):
    """
    Returns 'Apple' if significant RED is detected.
    Returns 'Orange' if significant ORANGE/YELLOW is detected.
    Returns None if ambiguous.
    """
    hsv = cv2.cvtColor(image_tile, cv2.COLOR_BGR2HSV)
    
    # RED RANGES (Red wraps around 0/180 in HSV)
    lower_red1 = np.array([0, 100, 50])
    upper_red1 = np.array([10, 255, 255])
    lower_red2 = np.array([160, 100, 50])
    upper_red2 = np.array([180, 255, 255])
    
    mask1 = cv2.inRange(hsv, lower_red1, upper_red1)
    mask2 = cv2.inRange(hsv, lower_red2, upper_red2)
    red_mask = mask1 + mask2
    red_pixels = cv2.countNonZero(red_mask)
    
    # ORANGE RANGE
    lower_orange = np.array([11, 100, 50])
    upper_orange = np.array([25, 255, 255])
    orange_mask = cv2.inRange(hsv, lower_orange, upper_orange)
    orange_pixels = cv2.countNonZero(orange_mask)
    
    total_pixels = image_tile.shape[0] * image_tile.shape[1]
    
    # If more than 15% of the tile is clearly RED, it's an Apple
    if red_pixels > (total_pixels * 0.15):
        return "Apple"
    # If more than 15% is clearly ORANGE, it's an Orange
    if orange_pixels > (total_pixels * 0.15):
        return "Orange"
        
    return None

def analyze_basket_hybrid():
    test_files = glob.glob(os.path.join(USER_IMAGES_DIR, "*.*"))
    if not test_files: return
    image_path = test_files[0]
    print(f"\nScanning: {os.path.basename(image_path)}")
    
    model.eval()
    img = cv2.imread(image_path)
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    h, w, _ = img.shape
    
    inf_transform = transforms.Compose([
        transforms.ToPILImage(),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])
    
    WINDOW_SIZE = 120 # Smaller window for better precision
    STRIDE = 60
    
    votes = {c: 0 for c in class_names if c != "Background"}
    detections = []
    
    print("Scanning Grid (Hybrid Mode)...")
    for y in range(0, h - WINDOW_SIZE, STRIDE):
        for x in range(0, w - WINDOW_SIZE, STRIDE):
            tile = img[y:y+WINDOW_SIZE, x:x+WINDOW_SIZE]
            
            # 1. ASK THE COLOR FILTER FIRST
            color_verdict = check_color(tile)
            
            final_label = None
            
            if color_verdict:
                # If color is obvious, trust it (overrides AI)
                final_label = color_verdict
                confidence = 1.0 
            else:
                # If color is dark/ambiguous, ASK THE AI
                tile_rgb = cv2.cvtColor(tile, cv2.COLOR_BGR2RGB)
                tile_tensor = inf_transform(tile_rgb).unsqueeze(0).to(DEVICE)
                with torch.no_grad():
                    outputs = model(tile_tensor)
                    probs = torch.nn.functional.softmax(outputs, dim=1)
                    conf, preds = torch.max(probs, 1)
                
                ai_label = class_names[preds.item()]
                # Lower threshold because lighting is bad
                if ai_label != "Background" and conf.item() > 0.60:
                    final_label = ai_label
                    confidence = conf.item()

            if final_label:
                votes[final_label] += 1
                detections.append({
                    'label': final_label,
                    'rect': (x, y, x+WINDOW_SIZE, y+WINDOW_SIZE),
                    'source': 'Color' if color_verdict else 'AI'
                })

    print(f"Final Votes: {votes}")
    
    if sum(votes.values()) == 0:
        print("No fruit found.")
        return

    # Majority Logic
    majority_fruit = max(votes, key=votes.get)
    minority_fruits = [f for f, c in votes.items() if f != majority_fruit and c > 1]
    
    output_img = img.copy()
    
    if len(minority_fruits) > 0:
        target = minority_fruits[0]
        print(f"ALERT: Misplaced {target} detected!")
        
        # Highlight ONLY the misplaced items
        for d in detections:
            if d['label'] == target:
                x1, y1, x2, y2 = d['rect']
                color = (0, 0, 255) # Red Box
                cv2.rectangle(output_img, (x1, y1), (x2, y2), color, 4)
                cv2.putText(output_img, f"{target}", (x1, y1-5), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
        
        # Banner
        cv2.rectangle(output_img, (0, 0), (w, 80), (0, 0, 255), -1)
        cv2.putText(output_img, f"MISPLACED {target.upper()} FOUND!", (20, 55), 
                   cv2.FONT_HERSHEY_SIMPLEX, 1.2, (255, 255, 255), 3)
    else:
        print(f"Result: Clean {majority_fruit} Basket.")
        cv2.rectangle(output_img, (0, 0), (w, 80), (0, 255, 0), -1)
        cv2.putText(output_img, f"CLEAN {majority_fruit.upper()} BASKET", (20, 55), 
                   cv2.FONT_HERSHEY_SIMPLEX, 1.2, (0, 0, 0), 3)

    plt.figure(figsize=(12,12))
    plt.imshow(cv2.cvtColor(output_img, cv2.COLOR_BGR2RGB))
    plt.axis('off')
    plt.show()

analyze_basket_hybrid()