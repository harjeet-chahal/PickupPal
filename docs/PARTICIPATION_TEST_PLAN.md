# Participation Logic Test Plan

This document describes a scripted test plan to verify the join/leave functionality with waitlist promotion.

## Test Setup

- **Game**: `maxPlayers = 2`
- **Users**: Alice (Host), Bob, Charlie, Diana

## Test Scenarios

### Scenario 1: Basic Join Flow

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Alice creates a game with maxPlayers=2 | Game created, status=PUBLISHED |
| 2 | Bob joins (POST /api/games/{id}/join) | Bob → CONFIRMED (1/2 spots) |
| 3 | Charlie joins | Charlie → CONFIRMED (2/2 spots) |
| 4 | Diana joins | Diana → WAITLISTED (rank=1) |
| 5 | Query game roster | confirmed: [Bob, Charlie], waitlist: [Diana] |

### Scenario 2: Waitlist Promotion

| Step | Action | Expected Result |
|------|--------|-----------------|
| 6 | Bob leaves (POST /api/games/{id}/leave) | Bob removed, Diana promoted → CONFIRMED |
| 7 | Query game roster | confirmed: [Charlie, Diana], waitlist: [] |

### Scenario 3: Multiple Waitlist

| Step | Action | Expected Result |
|------|--------|-----------------|
| 8 | Bob joins again | Bob → WAITLISTED (rank=1) |
| 9 | Eve joins | Eve → WAITLISTED (rank=2) |
| 10 | Charlie leaves | Charlie removed, Bob promoted |
| 11 | Query game roster | confirmed: [Diana, Bob], waitlist: [Eve (rank=1)] |

### Scenario 4: Waitlist User Leaves

| Step | Action | Expected Result |
|------|--------|-----------------|
| 12 | Eve leaves | Eve removed, no promotion needed |
| 13 | Query waitlist | waitlist: [] |

### Scenario 5: Edge Cases

| Step | Action | Expected Result |
|------|--------|-----------------|
| 14 | Bob tries to join again (already CONFIRMED) | Error 409: "Already joined" |
| 15 | Frank joins non-existent game | Error 404: "Game not found" |
| 16 | Alice (host) tries to leave | Error 400: "Host cannot leave" |

---

## curl Commands for Testing

```bash
# Replace {gameId} with actual game ID
# Replace Cookie with actual session token

# Join a game
curl -X POST "http://localhost:3000/api/games/{gameId}/join" \
  -H "Cookie: authjs.session-token=USER_TOKEN"

# Leave a game
curl -X POST "http://localhost:3000/api/games/{gameId}/leave" \
  -H "Cookie: authjs.session-token=USER_TOKEN"

# Check game roster
curl "http://localhost:3000/api/games/{gameId}"
```

---

## Expected API Responses

### Join - Confirmed
```json
{
  "message": "Successfully joined the game!",
  "participation": {
    "id": "...",
    "status": "CONFIRMED",
    "waitlistRank": null
  },
  "spotsRemaining": 1
}
```

### Join - Waitlisted
```json
{
  "message": "Added to waitlist (position 1)",
  "participation": {
    "id": "...",
    "status": "WAITLISTED",
    "waitlistRank": 1
  },
  "spotsRemaining": 0
}
```

### Leave - With Promotion
```json
{
  "message": "Successfully left the game",
  "promotedUser": {
    "message": "Diana was promoted from waitlist",
    "user": { "id": "...", "name": "Diana" }
  },
  "stats": {
    "confirmedCount": 2,
    "waitlistCount": 0,
    "spotsRemaining": 0
  }
}
```

### Leave - No Promotion Needed
```json
{
  "message": "Successfully left the game",
  "promotedUser": null,
  "stats": {
    "confirmedCount": 1,
    "waitlistCount": 0,
    "spotsRemaining": 1
  }
}
```

---

## Transaction Safety

Both `/join` and `/leave` use Prisma `$transaction()` to ensure:

1. **No overbooking**: Confirmed count checked and updated atomically
2. **No double promotion**: Only one waitlisted user promoted per leave
3. **Consistent rank ordering**: Waitlist ranks re-sequenced after changes
