# Frontend structure

| Folder | What goes there |
|---|---|
| `src/app/(auth)` | Login, register, verify email, reset password |
| `src/app/(shared)` | Pages every role uses: dashboard, class, notifications |
| `src/app/(member)` | Students and representatives: discussion |
| `src/app/(rep)` | Representative: roster, courses, invitations |
| `src/app/(publisher)` | Representative and lecturer: publishing |
| `src/components` | `layout` (shell), `ui` (generic), `dashboard` (one per section) |
| `src/services` | Backend calls by domain. Login, register and dashboard use them; other pages still call `lib/http` directly |
| `src/types` | Shapes of API responses |
| `src/config/navigation.ts` | Menu for each role |
| `src/hooks`, `src/lib/http.ts` | Current class; fetch and token refresh |

Folders in brackets don't appear in the URL. To connect a new endpoint: add its type,
add a function in `services`, then call it from a page. Admin pages will go in `app/(admin)`.
