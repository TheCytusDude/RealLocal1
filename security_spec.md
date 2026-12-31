# RealLocal Hoàn Kiếm — Firestore Security Specification

## 1. Data Invariants
1. **Public Readability**: `places/{placeId}`, `reviews/{reviewId}`, and `contributors/{contributorId}` are publicly readable (`allow read: if true`) to support real-time community discovery across Hoàn Kiếm.
2. **Verified Non-Guest Writes**: Guest/anonymous authentication is disabled. Every write requires a verified non-anonymous user (`request.auth != null && request.auth.token.firebase.sign_in_provider != 'anonymous' && request.auth.token.email_verified == true`).
3. **Places Read-Only Lockdown**: `places/{placeId}` is strictly read-only for all external clients (`allow read: if true; allow create, update, delete: if false;`). Food spots are curated and updated exclusively via the verified automated daily dataset pipeline (`src/data/scrapedOwnedPlaces.json`). The `isValidPlace` schema constraints remain documented for dataset validation (valid ID `^[a-zA-Z0-9_\-]+$`, allowed/required keys, `imageUrl.size() <= 100000`, 13 Hoàn Kiếm zones, geographic bounds `Lat 21.0200–21.0420`, `Lng 105.8400–105.8620`).
4. **Review Ownership & Non-Anonymous Invariant**: Every `reviews/{reviewId}` create requires `request.resource.data.uid == request.auth.uid`, `isAnonymous == false`, and `rating` between `0` and `5`. Updates and deletes strictly require `resource.data.uid == request.auth.uid`.
5. **Contributor Ownership**: Every `contributors/{contributorId}` create/update requires `request.resource.data.uid == request.auth.uid`, and updates/deletes require `resource.data.uid == request.auth.uid`.
