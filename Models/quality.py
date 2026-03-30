import tensorflow as tf
from tensorflow.keras.models import Sequential, Model
from tensorflow.keras.layers import Dense, Dropout, GlobalAveragePooling2D
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from tensorflow.keras.optimizers import Adam
import matplotlib.pyplot as plt
import numpy as np
import os
import kagglehub

# --- STEP 1: DOWNLOAD DATA ---
print("Downloading dataset...")
path = kagglehub.dataset_download("sriramr/fruits-fresh-and-rotten-for-classification")
TRAIN_DIR = os.path.join(path, 'dataset', 'train')
TEST_DIR = os.path.join(path, 'dataset', 'test')

# --- STEP 2: CONFIGURATION ---
# SOTA models usually expect 224x224 images
IMG_WIDTH, IMG_HEIGHT = 224, 224
BATCH_SIZE = 32
EPOCHS = 5

# --- STEP 3: DATA PREPROCESSING (CRITICAL FOR ACCURACY) ---
# We use the specific preprocessing function required by MobileNetV2
train_datagen = ImageDataGenerator(
    preprocessing_function=preprocess_input, # Smart scaling used by the model
    rotation_range=30,
    width_shift_range=0.2,
    height_shift_range=0.2,
    zoom_range=0.2,
    horizontal_flip=True,
    fill_mode='nearest'
)

test_datagen = ImageDataGenerator(
    preprocessing_function=preprocess_input
)

print("\n--- Loading Data ---")
train_generator = train_datagen.flow_from_directory(
    TRAIN_DIR,
    target_size=(IMG_WIDTH, IMG_HEIGHT),
    batch_size=BATCH_SIZE,
    class_mode='categorical'
).repeat()

test_generator = test_datagen.flow_from_directory(
    TEST_DIR,
    target_size=(IMG_WIDTH, IMG_HEIGHT),
    batch_size=BATCH_SIZE,
    class_mode='categorical'
).repeat()

# --- STEP 4: LOAD SOTA MODEL (TRANSFER LEARNING) ---
print("\n--- Downloading MobileNetV2 Base ---")
# Load MobileNetV2 without the top layer (the part that classifies 1000 things)
base_model = MobileNetV2(weights='imagenet',
                         include_top=False,
                         input_shape=(IMG_WIDTH, IMG_HEIGHT, 3))

# Freeze the base model so we don't ruin the pre-learned patterns
base_model.trainable = False

# --- STEP 5: ADD CUSTOM CLASSIFICATION HEAD ---
x = base_model.output
x = GlobalAveragePooling2D()(x) # Condense the features
x = Dense(128, activation='relu')(x) # Add a dense layer for learning
x = Dropout(0.2)(x) # Dropout to prevent overfitting
predictions = Dense(6, activation='softmax')(x) # 6 Output classes

# Combine them
model = Model(inputs=base_model.input, outputs=predictions)

# Compile with a lower learning rate for stability
model.compile(optimizer=Adam(learning_rate=0.0001),
              loss='categorical_crossentropy',
              metrics=['accuracy'])

print(model.summary())

# --- STEP 6: TRAIN ---
print("\n--- Starting Training ---")
history = model.fit(
    train_generator,
    steps_per_epoch=train_generator.samples // BATCH_SIZE,
    epochs=EPOCHS,
    validation_data=test_generator,
    validation_steps=test_generator.samples // BATCH_SIZE
)

# --- STEP 7: OPTIONAL FINE-TUNING (To squeeze out 1-2% more accuracy) ---
print("\n--- Fine Tuning (Optional) ---")
# Unfreeze the last few layers of the base model
base_model.trainable = True
# Freeze all layers except the last 20
for layer in base_model.layers[:-20]:
    layer.trainable = False

# Recompile with a VERY low learning rate
model.compile(optimizer=Adam(learning_rate=1e-5),
              loss='categorical_crossentropy',
              metrics=['accuracy'])

# Train for a few more epochs
history_fine = model.fit(
    train_generator,
    steps_per_epoch=train_generator.samples // BATCH_SIZE,
    epochs=5, # 5 more epochs
    validation_data=test_generator,
    validation_steps=test_generator.samples // BATCH_SIZE
)

# --- STEP 8: SAVE ---
model.save('sota_fruit_model.h5')
print("Model saved as sota_fruit_model.h5")

# --- STEP 9: PLOT RESULTS ---
acc = history.history['accuracy'] + history_fine.history['accuracy']
val_acc = history.history['val_accuracy'] + history_fine.history['accuracy']
loss = history.history['loss'] + history_fine.history['loss']
val_loss = history.history['val_loss'] + history_fine.history['val_loss']

plt.figure(figsize=(12, 6))
plt.subplot(1, 2, 1)
plt.plot(acc, label='Training Accuracy')
plt.plot(val_acc, label='Validation Accuracy')
plt.plot([EPOCHS-1,EPOCHS-1], plt.ylim(), label='Start Fine Tuning')
plt.legend(loc='lower right')
plt.title('Accuracy (Base + Fine Tuning)')

plt.subplot(1, 2, 2)
plt.plot(loss, label='Training Loss')
plt.plot(val_loss, label='Validation Loss')
plt.plot([EPOCHS-1,EPOCHS-1], plt.ylim(), label='Start Fine Tuning')
plt.legend(loc='upper right')
plt.title('Loss')
plt.show()