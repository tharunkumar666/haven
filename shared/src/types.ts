import type {
  AlertKind,
  AlertLevel,
  Gender,
  ReportReason,
  TripMode,
  TripStatus,
} from './schemas.js';

/**
 * Shapes the API returns. These are the wire format, not the DynamoDB items.
 * PK/SK and other storage details are stripped before anything leaves a Lambda.
 */

export interface Profile {
  userId: string;
  name: string;
  college: string;
  homeCity: string;
  avatarUrl?: string;
  /** Private. Never on a PublicUser, and never shown to another student. */
  gender: Gender;
  emailAlerts: boolean;
  createdAt: string;
}

/** The author of a trip or message, as other users see them. */
export interface PublicUser {
  userId: string;
  name: string;
  college: string;
  avatarUrl?: string;
}

export interface Trip {
  tripId: string;
  owner: PublicUser;
  fromCity: string;
  toCity: string;
  date: string;
  departStart: string;
  departEnd: string;
  mode: TripMode;
  seatsTotal: number;
  seatsTaken: number;
  notes?: string;
  /** Where you meet. Sent only to the owner and accepted members. */
  meetingPoint?: string;
  /**
   * Open to women only, set by the poster.
   *
   * Enforced two ways: the search index leaves these out for anyone who did
   * not answer `woman`, and the poster still approves every request by hand.
   * We verify a college email, not gender, so this is a stated preference the
   * poster enforces, not something the platform can guarantee. The UI says so.
   */
  womenOnly: boolean;
  status: TripStatus;
  createdAt: string;
  /** Most recent weather check. Absent until fogCheck has run. */
  latestAlert?: TripAlert;
}

export interface TripMember extends PublicUser {
  role: 'owner' | 'member';
  joinedAt: string;
  /** Set when they mark themselves home. */
  reachedAt?: string;
}

export interface JoinRequest {
  user: PublicUser;
  message?: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface ChatMessage {
  messageId: string;
  tripId: string;
  sender: PublicUser;
  text: string;
  sentAt: string;
}

export interface TripAlert {
  tripId: string;
  level: AlertLevel;
  kind: AlertKind;
  message: string;
  /** Metres. Below 1000 is fog; below 200 is dense fog. */
  visibilityM?: number;
  tempC?: number;
  checkedAt: string;
}

/**
 * A trip as one viewer sees it, and the wire shape of both GET /trips/{id}
 * and every row of GET /trips/search.
 *
 * Who is on a trip, its notes and its meeting point are only ever sent to the
 * owner and to accepted members; `requests` only to the owner. The optionality
 * here is the privacy cut, enforced in the handler and mirrored in the client,
 * so neither side can render what the other would not have sent.
 */
export interface TripView {
  trip: Trip;
  viewerRole: ViewerRole;
  memberCount: number;
  seatsLeft: number;
  /** Owner and accepted members only. */
  members?: TripMember[];
  /** Owner only. */
  requests?: JoinRequest[];
}

export type ViewerRole = 'owner' | 'member' | 'requested' | 'declined' | 'none';

/** What a shared link shows a parent or a friend. No chat, no join, no email. */
export interface SharedTrip {
  fromCity: string;
  toCity: string;
  date: string;
  departStart: string;
  departEnd: string;
  mode: TripMode;
  /** First names and colleges only. */
  travellers: { name: string; college: string }[];
  sharedBy: string;
  /**
   * Without the trip id. Whoever opens this link was given a link and nothing
   * else, and the id is the handle on everything else about the trip.
   */
  latestAlert?: Omit<TripAlert, 'tripId'>;
}

export interface Report {
  reportId: string;
  reportedUserId: string;
  byUserId: string;
  tripId?: string;
  reason: ReportReason;
  detail?: string;
  createdAt: string;
}

export interface AssistantSuggestion {
  tripId: string;
  fromCity: string;
  toCity: string;
  departStart: string;
  seatsLeft: number;
}

export interface AssistantResponse {
  answer: string;
  suggestions: AssistantSuggestion[];
  /** Questions left today, so the UI can show the quota. */
  remainingToday: number;
}

// --- WebSocket ---

export type ServerEvent =
  | { type: 'message'; message: ChatMessage }
  | { type: 'alert'; alert: TripAlert }
  | { type: 'member'; event: 'joined' | 'left' | 'reached'; member: TripMember };

export type ClientEvent =
  | { action: 'joinTrip'; tripId: string }
  | { action: 'sendMessage'; tripId: string; text: string }
  | { action: 'ping' };

// --- Errors ---

export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}
