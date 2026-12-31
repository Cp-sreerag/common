# COMMON — Cloud Firestore Schema & Security Architecture

All collections enforce least-privilege access via `firestore.rules`. Never store plaintext passwords, private tokens, or email addresses inside public `users` documents.

## Collections

| Collection | Visibility | Purpose | Key Fields |
|---|---|---|---|
| `users/{uid}` | Public read / Owner write | Identity & contribution profile | `name`, `username`, `location`, `country` (`'India'`), `roleLine`, `bio`, `interests[]`, `skills[]`, `languages[]`, `contributionsCount`, `updatedAtMs` |
| `user_private/{uid}` | Owner only | Theme, preferences | `theme`, `preferredInterests[]` |
| `interests/{id}` | Public read | Interest taxonomy | `name`, `slug`, `category` |
| `discussions/{id}` | Public read / Auth create | Questions & debates | `authorId`, `communityId?`, `category`, `title`, `body`, `tags[]`, `city`, `likes`, `responsesCount`, `evolvedProjectId?`, `createdAtMs` |
| `posts/{id}` | Public read / Auth create | Showcases & creative work | `creatorId`, `communityId?`, `sourceProjectId?`, `title`, `description`, `mediaType`, `mediaImage`, `skills[]`, `openForCollaboration`, `createdAtMs` |
| `communities/{id}` | Public if `!isPrivate` | Interest hubs | `name`, `slug`, `description`, `category`, `adminId`, `city`, `isPrivate`, `rules[]`, `resources[]`, `announcements[]`, `memberCount`, `createdAtMs` |
| `community_members/{id}` | Public read / Self or admin write | Membership join table | `communityId`, `userId`, `role` (`member`/`admin`), `joinedAtMs` |
| `projects/{id}` | Public read / Auth create | Open collaborative builds | `creatorId`, `communityId?`, `sourceDiscussionId?`, `title`, `problemStatement`, `requiredSkills[]`, `status`, `targetCollaborators`, `contributorCount`, `createdAtMs` |
| `project_members/{id}` | Public read / Self or creator delete | Project collaborators | `projectId`, `userId`, `joinedAtMs` |
| `events/{id}` | Public read / Auth create | Workshops & experiences | `organizerId`, `communityId?`, `title`, `format` (`online`/`offline`), `city`, `venue`, `isoDate`, `isFree`, `priceInr`, `capacity`, `participantCount` |
| `event_registrations/{id}` | Self or organizer read | Event RSVPs | `eventId`, `userId`, `status`, `createdAtMs` |
| `comments/{id}` | Public read / Owner write | Threaded replies | `targetType`, `targetId`, `authorId`, `text`, `createdAtMs` |
| `reactions/{id}` | Public read / Owner write | Appreciations | `targetId`, `userId`, `kind` |
| `bookmarks/{uid_itemId}` | Owner only | Saved items | `userId`, `itemId`, `createdAtMs` |
| `notifications/{id}` | Recipient only | Activity notifications | `recipientId`, `kind`, `title`, `body`, `read`, `targetRoute`, `targetId`, `createdAtMs` |
| `conversations/{id}` | Participants only | Contextual message threads | `title`, `contextType`, `contextLabel`, `participantIds[]`, `updatedAtMs` |
| `conversations/{id}/messages/{msgId}` | Participants only | Thread messages | `senderId`, `text`, `createdAtMs` |
| `reports/{id}` | Auth create / Backend read | Safety & moderation queue | `reporterId`, `targetType`, `targetId`, `reason`, `createdAtMs` |
| `blocks/{blockerId_blockedId}` | Owner only | User block list | `blockerId`, `blockedUserId`, `createdAtMs` |

## Pagination

All feed queries in `src/services/firestoreRepo.ts` use cursor-based pagination (`orderBy('createdAtMs', 'desc')`, `limit(10)`, `startAfter(lastDoc)`) backed by composite indexes in `firestore.indexes.json`.
