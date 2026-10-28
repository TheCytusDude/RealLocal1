# RealLocal Hoàn Kiếm — Firestore Security Specification

## 1. Data Invariants
1. **Public Readability**: `places/{placeId}`, `reviews/{reviewId}`, and `contributors/{contributorId}` are publicly readable (`allow read: if true`) to support community discovery across Hoàn Kiếm.
2. **Place Bounds & Integrity**: Every `places/{placeId}` write requires an authenticated user (`request.auth != null`), valid document ID (`^[a-zA-Z0-9_\-]+$`), valid zone (`Old Quarter`, `Lake Area`, `French Quarter`), and geographic coordinates strictly bounded within Hoàn Kiếm (`Lat 21.0200–21.0420`, `Lng 105.8400–105.8620`).
3. **Review Ownership & Rating Bounds**: Every `reviews/{reviewId}` create requires `request.resource.data.uid == request.auth.uid` and `rating` between `1` and `5`. Updates and deletes strictly require `resource.data.uid == request.auth.uid`.
4. **Contributor Ownership**: Every `contributors/{contributorId}` create/update requires `request.resource.data.uid == request.auth.uid`, and updates/deletes require `resource.data.uid == request.auth.uid`.
