# Ruqaiya Kitchen Security Specification

## 1. Data Invariants
1. **Menu Catalog (`/menuItems/{itemId}`)**: Publicly readable non-PII catalog. Only verified admins (`ruqaiyanasir0732@gmail.com` with `email_verified == true` or `/admins/{uid}`) can create, update, or delete menu items. All prices must be positive integers/numbers (`> 0 && <= 50000`) and categories strictly allowlisted.
2. **Kitchen Settings (`/settings/{settingId}`)**: Publicly readable non-PII kitchen operating hours, minimum order value, free delivery threshold, and Delhi zone fees. Writable only by verified admins.
3. **Customer Orders (`/orders/{orderId}`)**: Contains customer PII (`customerName`, `customerPhone`, `deliveryAddress`, `landmark`, `notes`). Never publicly readable or listable. Only the authenticated owner (`resource.data.userId == request.auth.uid`) or a verified admin can read/list orders. Creation enforces strict field allowlisting, bounded items array (`1..30`), valid Indian phone format, and server timestamps (`request.time`). Status updates and payment verifications are strictly admin-only.
4. **Public Order Tracking (`/orderTracking/{orderCode}`)**: Non-PII projection (`orderId`, `orderCode`, `deliveryZone`, `itemCount`, `total`, `paymentMethod`, `paymentStatus`, `status`, `createdAt`, `updatedAt`). `allow list: if false;` prevents scraping. Single-document `get` by valid `orderCode` allows customers to track their order status. Creation requires atomic existence of parent `/orders/{orderId}` via `existsAfter(...)`. Updates are strictly admin-only.
5. **Contact Inquiries (`/inquiries/{inquiryId}`)**: Contains sender PII (`name`, `phone`, `message`). Visitors can create inquiries with `status == 'New'` and `createdAt == request.time`, but only verified admins can read, list, update, or delete inquiries.
6. **Admins (`/admins/{uid}`)**: Only readable by the matching UID (`request.auth.uid == uid`). Client writes forbidden.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on Order**: Creating an order with an extra ghost key `isPaid: true` or `role: "admin"` (`hasOnly` rejects).
2. **Self-Confirmed Order Status**: Creating an order with `status: "Delivered"` or `paymentStatus: "Verified"` (create allows only `'Order Created'` / `'Pending Approval'` and `'Pending Verification'` / `'COD Pending Approval'`).
3. **Orphaned OrderTracking Creation**: Creating `/orderTracking/RK-DEL-9999` without an atomic batch create of `/orders/{orderId}` (`existsAfter` rejects).
4. **Order PII Scraping via List**: Unauthenticated or non-admin user executing `list` on `/orders` without `userId == request.auth.uid`.
5. **Tracking Enumeration via List**: Anyone executing `list` on `/orderTracking` (`allow list: if false`).
6. **Unverified Admin Email Spoof**: User with `email == "ruqaiyanasir0732@gmail.com"` and `email_verified == false` attempting admin write on `/menuItems`.
7. **ID Poisoning**: Creating `/menuItems/` or `/orders/` with a 1.5KB ID or invalid characters (`isValidId` rejects).
8. **Menu Price Tampering**: Non-admin attempting `update` on `/menuItems/chicken-biryani` to set `price: 1`.
9. **Unbounded Items Array (Denial of Wallet)**: Submitting an order with `items.size() > 30` or `items.size() == 0`.
10. **Client Timestamp Forgery**: Creating an order or inquiry with a backdated `createdAt` not equal to `request.time`.
11. **Inquiry PII Read by Non-Admin**: Signed-in non-admin customer reading `/inquiries` (`allow get, list: if isAdmin()`).
12. **Admin Privilege Self-Escalation**: Non-admin user attempting to write `/admins/{uid}` (`allow write: if false`).
