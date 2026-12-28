// UI types kept for the old themed components, plus backend-aligned API types.

export type Gender = "MALE" | "FEMALE" | "OTHER";
export type AccountStatus = "ACTIVE" | "UNVERIFIED" | "SUSPENDED";

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string;
  gender: Gender;
  profilePicture: string | null;
  createdAt: string;
  status: AccountStatus;
}

export type FriendshipStatus = "ACCEPTED" | "PENDING" | "REFUSED" | "CANCELED";

export interface Friendship {
  id: number;
  user1Id: number;
  user2Id: number;
  requesterId: number;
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
  verified: boolean;
}

export type Visibility = "PUBLIC" | "PRIVATE";

export interface Event {
  id: number;
  name: string;
  creatorId: number;
  description: string;
  visibility: Visibility;
  requestEnabled: boolean;
  eventDate: string;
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

export type ParticipationSource = "INVITATION" | "REQUEST" | "CREATOR" | "ADMIN";
export type Attendance = "GOING" | "ATTENDED" | "NO_SHOW";

export interface Participation {
  id: number;
  eventId: number;
  userId: number;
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

export type ApiGender = "male" | "female" | "other";
export type ApiRole = "user" | "admin";
export type ApiVisibility = "public" | "private";
export type ApiFriendshipStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type ApiEventRequestStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type ApiRequestType = "invitation" | "join";

export interface ApiUserResponse {
  uuid: string;
  full_name: string;
  birthdate: string;
  gender: ApiGender;
  role: ApiRole;
  picture_path: string | null;
}

export interface ApiAuthResponse {
  user: ApiUserResponse;
  token: string;
}

export interface ApiPlaceResponse {
  uuid: string;
  picture_path: string | null;
  longitude: number;
  latitude: number;
  name: string;
  description: string;
  verified: boolean;
}

export interface ApiPlaceCandidate {
  uuid: string;
  count: number;
}

export interface ApiEventResponse {
  uuid: string;
  place_id: string;
  user_id: string;
  name: string;
  description: string;
  request: boolean;
  visibility: ApiVisibility;
  started_at: string;
  duration: number;
}

export interface ApiFriendRequestResponse {
  uuid: string;
  sender: ApiUserResponse;
  sent_at: string;
  status: ApiFriendshipStatus;
}

export interface ApiAdminFriendship {
  uuid: string;
  user_a: string;
  user_b: string;
  sender_id: string;
  sent_at: string;
  status: ApiFriendshipStatus;
}

export interface ApiEventRequestResponse {
  uuid: string;
  event_id: string;
  sender_id: string;
  receiver_id: string;
  type: ApiRequestType;
  status: ApiEventRequestStatus;
  sent_at: string;
}

export interface ApiPendingRequestDTO {
  event_request_id: string;
  type: ApiRequestType;
  sent_at: string;
  event_id: string;
  event_name: string;
  user_id: string;
  user_name: string;
}

export interface ApiParticipation {
  event_id: string;
  user_id: string;
  joined_at: string;
}

export type ApiAdminParticipation = ApiParticipation;

export interface ApiErrorBody {
  error: string;
  message: string;
}
