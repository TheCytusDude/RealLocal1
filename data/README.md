# RealLocal Places Dataset

This folder contains the verified places data for RealLocal Hoàn Kiếm, Hanoi.

## Schema for `places.json`

Each entry in `places.json` must adhere to the following schema:

```json
[
  {
    "id": "place-1",
    "name": "Café Giảng",
    "dish": "Cà phê trứng (Egg coffee)",
    "address": "39 Nguyễn Hữu Huân, Hàng Bạc, Hoàn Kiếm, Hà Nội",
    "lat": 21.0345,
    "lng": 105.8532,
    "cuisine": ["Cafe", "Vietnamese", "Heritage"],
    "mealTypes": ["Breakfast", "Dessert"],
    "dietary": ["Vegetarian Friendly"],
    "photoUrl": "https://example.com/photo.jpg"
  }
]
```

## How to Import to Firestore

To import this dataset into your Firebase Firestore project:

1. Obtain a Firebase service account private key JSON file from your Firebase Project Console (Project Settings -> Service Accounts).
2. Set the environment variable:
   ```bash
   export FIREBASE_SERVICE_ACCOUNT_PATH="./service-account-key.json"
   ```
3. Run the import script:
   ```bash
   node scripts/import-places.mjs
   ```

The script will securely read `data/places.json` and upload/update documents in the `places` collection without modifying or overwriting existing user reviews.
