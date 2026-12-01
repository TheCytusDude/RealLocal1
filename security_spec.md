# RealLocal Hoàn Kiếm — Firestore Security Specification

## 1. Data Invariants
1. **Public Readability**: `places/{placeId}`, `reviews/{reviewId}`, and `contributors/{contributorId}` are publicly readable (`allow read: if true`) to support real-time community discovery across Hoàn Kiếm.
2. **Verified Non-Guest Writes**: Guest/anonymous authentication is disabled. Every write requires a verified non-anonymous user (`request.auth != null && request.auth.token.firebase.sign_in_provider != 'anonymous' && request.auth.token.email_verified == true`).
3. **Place Bounds & Zones**: Every `places/{placeId}` write requires valid document ID (`^[a-zA-Z0-9_\-]+$`), valid zone among the 13 Hoàn Kiếm zones (`Old Quarter`, `Lake Area`, `French Quarter`, `Đồng Xuân`, `Cửa Nam`, `Tràng Tiền`, `Phùng Hưng`, `Tạ Hiện`, `Hàng Buồm`, `Chương Dương`, `Lý Thường Kiệt`, `Cửa Đông`, `Nhà Thờ`), and geographic coordinates strictly bounded within Hoàn Kiếm (`Lat 21.0200–21.0420`, `Lng 105.8400–105.8620`). Optional `isPlaceholder` and `simpleMacros` fields are type-checked.
4. **Review Ownership & Non-Anonymous Invariant**: Every `reviews/{reviewId}` create requires `request.resource.data.uid == request.auth.uid`, `isAnonymous == false`, and `rating` between `0` and `5`. Updates and deletes strictly require `resource.data.uid == request.auth.uid`.
5. **Contributor Ownership**: Every `contributors/{contributorId}` create/update requires `request.resource.data.uid == request.auth.uid`, and updates/deletes require `resource.data.uid == request.auth.uid`.
