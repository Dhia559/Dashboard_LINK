// Domain types for the LINK platform.
// They mirror the PostgreSQL tables (minus secrets such as password_hash,
// which the admin UI must never receive or display).

export type Gender = "MALE" | "FEMALE";

/** Mock-only account state, not a database column. */
export type AccountStatus = "ACTIVE" | "UNVERIFIED" | "SUSPENDED";

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string; // ISO date (yyyy-mm-dd)
  gender: Gender;
  profilePicture: string | null; // data URL or null → initials
  createdAt: string; // ISO datetime
  status: AccountStatus;
}

export type FriendshipStatus = "ACCEPTED" | "PENDING" | "REFUSED" | "CANCELED";

export interface Friendship {
  id: number;
  user1Id: number;
  user2Id: number;
  requesterId: number; // always user1Id or user2Id
  status: FriendshipStatus;
  createdAt: string;
  respondedAt: string | null;
}

export interface Place {
  id: number;
  name: string;
  ownerId: number;
  description: string;
  latitude: number;
  longitude: number;
  picture: string | null;
  createdAt: string;
}

export type Visibility = "PUBLIC" | "PRIVATE";

export interface Event {
  id: number;
  name: string;
  creatorId: number;
  description: string;
  visibility: Visibility;
  requestEnabled: boolean;
  eventDate: string; // ISO datetime
  placeId: number | null;
  createdAt: string;
}

export type ResponseStatus = "PENDING" | "ACCEPTED" | "DECLINED";

export interface Invitation {
  id: number;
  senderId: number;
  receiverId: number;
  eventId: number;
  status: ResponseStatus;
  createdAt: string;
  respondedAt: string | null;
}

export interface EventRequest {
  id: number;
  userId: number;
  eventId: number;
  status: ResponseStatus;
  requestedAt: string;
  respondedAt: string | null;
}

export type ParticipationSource = "CREATOR" | "INVITATION" | "REQUEST" | "ADMIN";
export type Attendance = "GOING" | "ATTENDED" | "NO_SHOW";

export interface Participation {
  id: number;
  userId: number;
  eventId: number;
  source: ParticipationSource;
  attendance: Attendance;
  joinedAt: string;
}

export interface Database {
  users: User[];
  friendships: Friendship[];
  places: Place[];
  events: Event[];
  invitations: Invitation[];
  requests: EventRequest[];
  participations: Participation[];
}

export type CollectionName = keyof Database;
