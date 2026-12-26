# Nook API

Base URL `/api`. JSON in, JSON out. Send `Authorization: Bearer <accessToken>` for protected routes.
Errors always look like `{ "error": { "code", "message", "details?" } }`; validation errors are `422` with `details: [{ field, message }]`.
Lists return `{ data: [...], meta: { page, limit, total, pages } }` and accept `page`, `limit` (max 100), `q`, `sort`, `order`.

Access: **public**, **auth** (any logged-in user), **admin**.

## Auth  `/auth`
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | /auth/register | public | `{name,email,password}` → `{accessToken,user}` + refresh cookie |
| POST | /auth/login | public | `{email,password}`. 423 after 5 failures (15 min) |
| POST | /auth/refresh | cookie | Rotates the refresh token, returns a new access token |
| POST | /auth/logout | public | Revokes this session |
| POST | /auth/logout-all | auth | Revokes every session |
| GET / PATCH | /auth/me | auth | Read / update `name` |
| POST | /auth/change-password | auth | `{currentPassword,newPassword}` |
| POST | /auth/forgot | public | Always 200. The link is logged by the mailer stub |
| POST | /auth/reset | public | `{token,password}` |

## Public content (read public, write admin)
`/spaces` `/seats` `/menu` `/plans` `/events` `/posts`. Full CRUD each: `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`.
Non-admins only see active spaces and seats, available menu items and published posts.
Filters: seats `spaceId`, `active`; menu `category`, `available`; posts `published`.
Extras: `POST /plans/:id/subscribe` (auth), `POST|DELETE /events/:id/rsvp` (auth).
`POST /contact` (public, rate limited) `{name,email,body}`.

## Booking
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | /availability?startTime=ISO&hours=1 | public | Seats with `available` for that window |
| POST | /bookings | auth | `{seatId,startTime,hours,items?:[{menuItemId,qty}],redeemPoints?}` → `{data,receipt}`. 409 on clash |
| GET | /bookings | auth | Members: own. Admins: all, filter `status,seatId,userId,from,to` |
| GET | /bookings/:id | owner/admin | |
| GET | /bookings/:id/receipt | owner/admin | `{lines,tax,total,text}`; `text` is monospace, ready to print |
| PATCH | /bookings/:id/cancel | owner/admin | Reverses points |
| PATCH / DELETE | /bookings/:id | admin | Set status `completed`/`no_show`, or delete |

## Rewards  `/rewards`
`GET /rewards` (auth) → `{points, redeemAt, ledger}`. `POST /rewards/adjust` (admin) `{userId,points,reason}`.

## Admin
| Method | Path | Notes |
|---|---|---|
| CRUD | /users | Filters `q,role,status`. Cannot remove the last admin |
| GET | /admin/reports/summary?days=30 | totals, daily, byZone, topMenuItems |
| GET | /admin/audit-logs | Filters `entity,action,actorId,from,to` |
| GET / PATCH / DELETE | /admin/messages | Contact form inbox |

`GET /health` for uptime checks.
