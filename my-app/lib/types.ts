export type Gender = "MALE" | "FEMALE" | "OTHER";
export type Visibility = "PUBLIC" | "PRIVATE";

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string;
  gender: Gender;
  profilePicture: string | null;
  createdAt: string;
  status: "ACTIVE";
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
