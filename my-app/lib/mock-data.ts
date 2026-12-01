// Centralized mock data for the LINK admin prototype.
//
// Everything is generated from a seeded random generator, relative to the
// moment of first load, so that "today / this week / this month" statistics
// always have content. Relationships use IDs exactly like foreign keys would.
// Once generated, the data is persisted in localStorage by the store.

import type {
  Database,
  Event,
  EventRequest,
  Friendship,
  FriendshipStatus,
  Gender,
  Invitation,
  Participation,
  Place,
  ResponseStatus,
  User,
  Visibility,
} from "./types";

// ── Deterministic randomness ────────────────────────────────────────────────
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

// ── Raw material ────────────────────────────────────────────────────────────
const FEMALE_NAMES = [
  "Yasmine", "Sarra", "Amira", "Ines", "Mariem", "Nour", "Lina", "Chloé", "Emna",
  "Rania", "Salma", "Hiba", "Camille", "Aya", "Meriem", "Leila", "Sofia", "Zeineb",
  "Asma", "Olfa", "Manon", "Dorra", "Eya", "Wiem",
];
const MALE_NAMES = [
  "Ahmed", "Youssef", "Omar", "Mehdi", "Karim", "Aziz", "Hamza", "Skander", "Lucas",
  "Firas", "Bilel", "Anis", "Rami", "Walid", "Malek", "Nassim", "Adam", "Elyes",
  "Hedi", "Yassine", "Louis", "Seif", "Khalil", "Iheb",
];
const LAST_NAMES = [
  "Trabelsi", "Ben Ali", "Gharbi", "Jaziri", "Hammami", "Mejri", "Chaabane", "Dridi",
  "Khelifi", "Saidi", "Ferchichi", "Mansouri", "Belhaj", "Riahi", "Martin", "Laurent",
  "Haddad", "Zouari", "Ayari", "Toumi", "Sassi", "Karray", "Masmoudi", "Ben Salah",
];
const EMAIL_DOMAINS = ["gmail.com", "outlook.com", "yahoo.fr", "icloud.com", "proton.me"];

const PLACES: Array<Pick<Place, "name" | "description" | "latitude" | "longitude">> = [
  { name: "Café des Délices", latitude: 36.8697, longitude: 10.3486, description: "Terraced café above the bay of Sidi Bou Said. Regulars meet here at sunset." },
  { name: "Lac 2 running loop", latitude: 36.8454, longitude: 10.2731, description: "Flat 5 km loop around the lake with water points every kilometre." },
  { name: "Rooftop Bab Bhar", latitude: 36.7997, longitude: 10.1801, description: "Rooftop terrace overlooking the medina gate, open late on weekends." },
  { name: "La Marsa beach", latitude: 36.8783, longitude: 10.3247, description: "Wide public beach, busiest between June and September." },
  { name: "Antonine Baths", latitude: 36.853, longitude: 10.3328, description: "Roman bath ruins in Carthage. Guided tours start at the main gate." },
  { name: "Gammarth Padel Club", latitude: 36.918, longitude: 10.287, description: "Six covered courts, rackets available to rent at the desk." },
  { name: "Belvédère Park", latitude: 36.8211, longitude: 10.1795, description: "The city's largest park, with shaded lawns near the casino entrance." },
  { name: "Cinéma Le Rio", latitude: 36.7998, longitude: 10.1817, description: "Independent cinema screening Arab and African films." },
  { name: "Meeple board game café", latitude: 36.8606, longitude: 10.1629, description: "Over 400 games on the shelves and staff who explain the rules." },
  { name: "Hammamet medina walls", latitude: 36.3995, longitude: 10.6155, description: "Fortified old town on the seafront, best visited in the morning." },
  { name: "Boujaafar beach", latitude: 35.8306, longitude: 10.6406, description: "Central Sousse beach with volleyball nets near the corniche." },
  { name: "Bab Diwan", latitude: 34.7317, longitude: 10.763, description: "Main gate of the Sfax medina and a common meeting point." },
  { name: "Bizerte old port", latitude: 37.2747, longitude: 9.8739, description: "Colourful harbour lined with seafood restaurants." },
  { name: "Zaghouan Water Temple", latitude: 36.3934, longitude: 10.1423, description: "Roman nymphaeum at the foot of Mount Zaghouan, trailhead for the summit." },
  { name: "Ain Draham forest trail", latitude: 36.7766, longitude: 8.687, description: "Cork oak forest trail, 12 km round trip with a campsite at the top." },
  { name: "El Menzah court", latitude: 36.837, longitude: 10.166, description: "Outdoor basketball court with lights until 23:00." },
  { name: "Cité de la Culture", latitude: 36.8105, longitude: 10.1806, description: "Concert halls, theatre and a rooftop terrace on Avenue Mohammed V." },
  { name: "Lac 1 co-working hub", latitude: 36.8325, longitude: 10.235, description: "Co-working space with a large event room and a café." },
  { name: "Houmt Souk square", latitude: 33.8758, longitude: 10.8575, description: "Market square in Djerba surrounded by street-food stalls." },
  { name: "Ribat of Monastir", latitude: 35.7773, longitude: 10.8261, description: "Eighth-century fortress by the sea, with a view from the watchtower." },
  { name: "Tabarka coral cove", latitude: 36.955, longitude: 8.756, description: "Rocky cove with clear water, popular for snorkeling." },
  { name: "Kélibia fort viewpoint", latitude: 36.8486, longitude: 11.105, description: "Hilltop fortress with a view over the Cap Bon coastline." },
];

const EVENTS: Array<{
  name: string;
  description: string;
  place: number | null;
  visibility: Visibility;
  requestEnabled: boolean;
  offsetDays: number; // relative to today, negative = past
  hour: number;
}> = [
  { name: "Sunset photo walk", place: 0, visibility: "PUBLIC", requestEnabled: true, offsetDays: 3, hour: 17, description: "Bring any camera, phones welcome. We walk from the café down to the marina." },
  { name: "Saturday morning 10K", place: 1, visibility: "PUBLIC", requestEnabled: false, offsetDays: 5, hour: 7, description: "Two laps of the lake at a conversational pace, coffee afterwards." },
  { name: "Board game night", place: 8, visibility: "PUBLIC", requestEnabled: true, offsetDays: -6, hour: 19, description: "Strategy games table and party games table. Beginners welcome." },
  { name: "Yasmine's birthday dinner", place: 2, visibility: "PRIVATE", requestEnabled: false, offsetDays: 9, hour: 20, description: "Dinner on the rooftop. Invitation only." },
  { name: "Beach volleyball pickup", place: 3, visibility: "PUBLIC", requestEnabled: true, offsetDays: 2, hour: 16, description: "Mixed teams of four, we rotate every 15 points." },
  { name: "Padel doubles ladder", place: 5, visibility: "PUBLIC", requestEnabled: true, offsetDays: 12, hour: 18, description: "Monthly ladder, intermediate level. Courts are booked for two hours." },
  { name: "Film club: Tunisian shorts", place: 7, visibility: "PUBLIC", requestEnabled: true, offsetDays: -12, hour: 20, description: "Five short films followed by a discussion with one of the directors." },
  { name: "Carthage history tour", place: 4, visibility: "PUBLIC", requestEnabled: true, offsetDays: 20, hour: 10, description: "Two-hour walk through the baths and the Punic ports with a guide." },
  { name: "Founders breakfast", place: 17, visibility: "PRIVATE", requestEnabled: true, offsetDays: 7, hour: 8, description: "Small breakfast for early-stage founders. Request a seat with a one-line intro." },
  { name: "Hammamet weekend escape", place: 9, visibility: "PRIVATE", requestEnabled: false, offsetDays: 26, hour: 9, description: "Shared house for two nights. Car seats are organised in the group." },
  { name: "Zaghouan sunrise hike", place: 13, visibility: "PUBLIC", requestEnabled: true, offsetDays: -20, hour: 5, description: "Summit at sunrise, 900 m of elevation. Headlamps required." },
  { name: "Ain Draham camping trip", place: 14, visibility: "PRIVATE", requestEnabled: true, offsetDays: 38, hour: 10, description: "Two days in the forest. Tents can be shared." },
  { name: "3x3 basketball tournament", place: 15, visibility: "PUBLIC", requestEnabled: true, offsetDays: -3, hour: 18, description: "Eight teams, single elimination. Register as a team of three or four." },
  { name: "Jazz evening at the Cité", place: 16, visibility: "PUBLIC", requestEnabled: false, offsetDays: 15, hour: 21, description: "Group tickets for the quartet concert, then drinks on the terrace." },
  { name: "Djerba food crawl", place: 18, visibility: "PUBLIC", requestEnabled: true, offsetDays: -35, hour: 12, description: "Six stalls, one afternoon. Come hungry." },
  { name: "Picnic at Belvédère", place: 6, visibility: "PUBLIC", requestEnabled: false, offsetDays: 1, hour: 13, description: "Everyone brings one dish. Blankets near the main lawn." },
  { name: "Old port fish dinner", place: 12, visibility: "PRIVATE", requestEnabled: false, offsetDays: -9, hour: 20, description: "Table for ten at the harbour, fixed menu." },
  { name: "Spring clean-up at La Marsa", place: 3, visibility: "PUBLIC", requestEnabled: true, offsetDays: -150, hour: 9, description: "Bags and gloves provided. We finish with coffee on the corniche." },
  { name: "Monastir ribat photo trip", place: 19, visibility: "PUBLIC", requestEnabled: true, offsetDays: -120, hour: 8, description: "Day trip by louage, back before sunset." },
  { name: "Kélibia sunset picnic", place: 21, visibility: "PRIVATE", requestEnabled: false, offsetDays: -96, hour: 17, description: "Small group picnic at the fort. Bring something to share." },
  { name: "Sfax medina food walk", place: 11, visibility: "PUBLIC", requestEnabled: true, offsetDays: -75, hour: 11, description: "Sweets, mlewi and coffee through the old town." },
  { name: "Bizerte harbour kayak", place: 12, visibility: "PUBLIC", requestEnabled: true, offsetDays: -58, hour: 9, description: "Two-hour paddle around the old port. Kayaks rented on site." },
  { name: "Sousse beach volleyball cup", place: 10, visibility: "PUBLIC", requestEnabled: true, offsetDays: -44, hour: 16, description: "Teams of four, round robin, then finals at sunset." },
  { name: "Coral snorkeling day", place: 20, visibility: "PUBLIC", requestEnabled: true, offsetDays: 31, hour: 9, description: "Boat leaves at 9:30. Masks and fins provided." },
];

// ── Helpers ─────────────────────────────────────────────────────────────────
function slug(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

// ── Generator ───────────────────────────────────────────────────────────────
export function generateMockDatabase(now: Date = new Date()): Database {
  const rand = mulberry32(20261201);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const between = (min: number, max: number) => min + rand() * (max - min);
  const int = (min: number, max: number) => Math.floor(between(min, max + 1));

  const nowMs = now.getTime();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();

  /** A moment earlier today (never in the future). */
  const earlierToday = () => todayMs + rand() * Math.max(nowMs - todayMs - 60_000, 0);
  /** A moment `d` days ago, during waking hours. */
  const daysAgo = (d: number) =>
    d <= 0 ? earlierToday() : todayMs - d * DAY + between(8, 22) * HOUR;
  /** A random moment between two timestamps, clamped to now. */
  const momentBetween = (from: number, to: number) =>
    Math.min(from + rand() * Math.max(to - from, 0), nowMs);
  const iso = (ms: number) => new Date(ms).toISOString();
  /** An answer 1–72 h after the request, or, if that would be in the future, some time before now. */
  const respond = (createdMs: number) => {
    const latest = nowMs - 5 * 60_000;
    const planned = createdMs + between(1, 72) * HOUR;
    return iso(planned <= latest ? planned : createdMs + rand() * Math.max(latest - createdMs, 0));
  };

  // Users: growth accelerates toward today, with three sign-ups today.
  const USER_COUNT = 48;
  const users: User[] = [];
  const usedEmails = new Set<string>();
  for (let i = 0; i < USER_COUNT; i++) {
    const gender: Gender = i % 2 === 0 ? "FEMALE" : "MALE";
    const firstName = gender === "FEMALE" ? FEMALE_NAMES[i / 2] : MALE_NAMES[(i - 1) / 2];
    const lastName = pick(LAST_NAMES);
    let email = `${slug(firstName)}.${slug(lastName)}@${pick(EMAIL_DOMAINS)}`;
    while (usedEmails.has(email)) email = email.replace("@", `${int(1, 99)}@`);
    usedEmails.add(email);

    const progress = i / (USER_COUNT - 1);
    const d = i >= USER_COUNT - 3 ? 0 : Math.max(1, Math.round(300 * Math.pow(1 - progress, 1.25)));
    const year = int(1986, 2006);

    users.push({
      id: 1001 + i,
      firstName,
      lastName,
      email,
      birthDate: `${year}-${pad(int(1, 12))}-${pad(int(1, 28))}`,
      gender,
      profilePicture: null,
      createdAt: iso(daysAgo(d)),
      status: i >= USER_COUNT - 2 ? "UNVERIFIED" : i === 7 || i === 22 || i === 31 ? "SUSPENDED" : "ACTIVE",
    });
  }
  users.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const userMs = (id: number) => Date.parse(users.find((u) => u.id === id)!.createdAt);

  // Friendships: unique pairs, created after both people joined.
  const FRIENDSHIP_COUNT = 110;
  const friendships: Friendship[] = [];
  const pairs = new Set<string>();
  // Older requests have usually been answered; recent ones are often still pending.
  const statusRoll = (createdMs: number): FriendshipStatus => {
    const r = rand();
    const recent = nowMs - createdMs < 5 * DAY;
    if (recent) return r < 0.5 ? "ACCEPTED" : r < 0.82 ? "PENDING" : r < 0.94 ? "REFUSED" : "CANCELED";
    return r < 0.74 ? "ACCEPTED" : r < 0.8 ? "PENDING" : r < 0.92 ? "REFUSED" : "CANCELED";
  };
  while (friendships.length < FRIENDSHIP_COUNT) {
    const a = pick(users);
    const b = pick(users);
    const key = [a.id, b.id].sort().join("-");
    if (a.id === b.id || pairs.has(key)) continue;
    pairs.add(key);
    const forceToday = friendships.length >= FRIENDSHIP_COUNT - 3;
    const earliest = Math.max(userMs(a.id), userMs(b.id));
    // People who joined today have had little time to connect: keep those pairs rare.
    if (!forceToday && earliest >= todayMs && rand() < 0.85) {
      pairs.delete(key);
      continue;
    }
    const created = forceToday ? Math.max(earlierToday(), earliest) : momentBetween(earliest, nowMs - HOUR);
    const status = forceToday ? (friendships.length === FRIENDSHIP_COUNT - 1 ? "ACCEPTED" : "PENDING") : statusRoll(created);
    friendships.push({
      id: friendships.length + 1,
      user1Id: a.id,
      user2Id: b.id,
      requesterId: rand() < 0.5 ? a.id : b.id,
      status,
      createdAt: iso(created),
      respondedAt: status === "PENDING" ? null : respond(created),
    });
  }

  // Places
  const places: Place[] = PLACES.map((p, i) => {
    const owner = pick(users);
    return {
      id: 2001 + i,
      ...p,
      ownerId: owner.id,
      picture: null,
      createdAt: iso(momentBetween(userMs(owner.id), nowMs - DAY)),
    };
  });

  // Events, plus the invitations, requests and participations that hang off them.
  const events: Event[] = [];
  const invitations: Invitation[] = [];
  const requests: EventRequest[] = [];
  const participations: Participation[] = [];

  EVENTS.forEach((e, i) => {
    const eventMs = todayMs + e.offsetDays * DAY + e.hour * HOUR + (rand() < 0.5 ? 30 * 60_000 : 0);
    const plannedCreation = eventMs - between(6, 25) * DAY;
    const eligibleCreators = users.filter((u) => Date.parse(u.createdAt) < Math.min(plannedCreation, nowMs - DAY));
    const creator = pick(eligibleCreators.length ? eligibleCreators : users);
    const createdMs = Math.min(Math.max(plannedCreation, userMs(creator.id) + HOUR), nowMs - 2 * HOUR);
    const event: Event = {
      id: 3001 + i,
      name: e.name,
      creatorId: creator.id,
      description: e.description,
      visibility: e.visibility,
      requestEnabled: e.requestEnabled,
      eventDate: iso(eventMs),
      placeId: e.place === null ? null : places[e.place].id,
      createdAt: iso(createdMs),
    };
    events.push(event);

    const isPast = eventMs < nowMs;
    const attendance = () => (isPast ? (rand() < 0.85 ? "ATTENDED" : "NO_SHOW") : "GOING") as Participation["attendance"];
    const responseRoll = (): ResponseStatus => {
      const r = rand();
      if (isPast) return r < 0.75 ? "ACCEPTED" : "DECLINED";
      return r < 0.45 ? "ACCEPTED" : r < 0.8 ? "PENDING" : "DECLINED";
    };
    const responseWindowEnd = Math.min(eventMs, nowMs);

    participations.push({
      id: participations.length + 1,
      userId: creator.id,
      eventId: event.id,
      source: "CREATOR",
      attendance: isPast ? "ATTENDED" : "GOING",
      joinedAt: event.createdAt,
    });

    const involved = new Set<number>([creator.id]);
    const pool = users.filter((u) => u.id !== creator.id && Date.parse(u.createdAt) < responseWindowEnd);

    // Invitations from the creator
    const inviteCount = e.visibility === "PRIVATE" ? int(3, 4) : int(1, 3);
    for (let k = 0; k < inviteCount; k++) {
      const receiver = pick(pool);
      if (!receiver || involved.has(receiver.id)) continue;
      involved.add(receiver.id);
      const created = momentBetween(Math.max(createdMs, userMs(receiver.id)), responseWindowEnd);
      const status = responseRoll();
      const respondedAt = status === "PENDING" ? null : respond(created);
      invitations.push({
        id: invitations.length + 1,
        senderId: creator.id,
        receiverId: receiver.id,
        eventId: event.id,
        status,
        createdAt: iso(created),
        respondedAt,
      });
      if (status === "ACCEPTED") {
        participations.push({ id: participations.length + 1, userId: receiver.id, eventId: event.id, source: "INVITATION", attendance: attendance(), joinedAt: respondedAt! });
      }
    }

    // Join requests, only where the creator allows them
    if (e.requestEnabled) {
      const requestCount = int(1, 3);
      for (let k = 0; k < requestCount; k++) {
        const requester = pick(pool);
        if (!requester || involved.has(requester.id)) continue;
        involved.add(requester.id);
        const requested = momentBetween(Math.max(createdMs, userMs(requester.id)), responseWindowEnd);
        const status = responseRoll();
        const respondedAt = status === "PENDING" ? null : respond(requested);
        requests.push({
          id: requests.length + 1,
          userId: requester.id,
          eventId: event.id,
          status,
          requestedAt: iso(requested),
          respondedAt,
        });
        if (status === "ACCEPTED") {
          participations.push({ id: participations.length + 1, userId: requester.id, eventId: event.id, source: "REQUEST", attendance: attendance(), joinedAt: respondedAt! });
        }
      }
    }
  });

  return { users, friendships, places, events, invitations, requests, participations };
}
