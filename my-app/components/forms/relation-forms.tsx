"use client";

// Forms for the "relationship" tables: friendships, invitations,
// event requests and participations.

import { useState } from "react";
import { toast } from "sonner";
import { EntitySelect } from "@/components/shared/entity-select";
import { FormField } from "@/components/shared/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fullName } from "@/lib/format";
import { useStore } from "@/lib/store";
import type {
  Attendance,
  EventRequest,
  Friendship,
  FriendshipStatus,
  Invitation,
  Participation,
  ParticipationSource,
  ResponseStatus,
} from "@/lib/types";
import { useDomain } from "@/lib/use-domain";
import { FormDialog } from "./form-dialog";

function StatusSelect<T extends string>({
  id,
  value,
  onChange,
  options,
}: {
  id: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)}>
      <SelectTrigger id={id} className="h-9 w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const RESPONSE_OPTIONS: { value: ResponseStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "DECLINED", label: "Declined" },
];

/** respondedAt follows the status: cleared while pending, stamped when answered. */
function respondedAtFor(status: string, previousStatus: string | undefined, previous: string | null | undefined) {
  if (status === "PENDING") return null;
  if (status === previousStatus && previous) return previous;
  return new Date().toISOString();
}

// ── Friendship ──────────────────────────────────────────────────────────────
interface FriendshipProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  friendship?: Friendship;
  defaults?: { user1Id?: number };
}

export function FriendshipFormDialog(props: FriendshipProps) {
  if (!props.open) return null;
  return <FriendshipForm {...props} />;
}

function FriendshipForm({ open, onOpenChange, friendship, defaults }: FriendshipProps) {
  const { db, create, update } = useStore();
  const [user1Id, setUser1] = useState<number | null>(friendship?.user1Id ?? defaults?.user1Id ?? null);
  const [user2Id, setUser2] = useState<number | null>(friendship?.user2Id ?? null);
  const [requester, setRequester] = useState<"user1" | "user2">(
    friendship && friendship.requesterId === friendship.user2Id ? "user2" : "user1",
  );
  const [status, setStatus] = useState<FriendshipStatus>(friendship?.status ?? "PENDING");
  const [error, setError] = useState<string | null>(null);
  const fail = (message: string) => {
    setError(message);
    return false;
  };
  const editing = !!friendship;

  const submit = () => {
    if (!user1Id || !user2Id) return fail("Choose both people.");
    if (user1Id === user2Id) return fail("A person can't be friends with themselves.");
    const duplicate = db?.friendships.find(
      (f) =>
        f.id !== friendship?.id &&
        ((f.user1Id === user1Id && f.user2Id === user2Id) || (f.user1Id === user2Id && f.user2Id === user1Id)),
    );
    if (duplicate) return fail("These two people already have a friendship record.");

    const requesterId = requester === "user1" ? user1Id : user2Id;
    const respondedAt = respondedAtFor(status, friendship?.status, friendship?.respondedAt);
    if (friendship) {
      update("friendships", friendship.id, { status, requesterId, respondedAt });
      toast.success(`Friendship marked as ${status.toLowerCase()}`);
    } else {
      create("friendships", { user1Id, user2Id, requesterId, status, createdAt: new Date().toISOString(), respondedAt });
      toast.success("Friendship created");
    }
    return true;
  };

  const u1 = db?.users.find((u) => u.id === user1Id);
  const u2 = db?.users.find((u) => u.id === user2Id);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit friendship" : "Create friendship"}
      description={editing ? `Between ${fullName(u1)} and ${fullName(u2)}.` : "Link two people as friends or record a pending request."}
      submitLabel={editing ? "Save changes" : "Create friendship"}
      onSubmit={submit}
    >
      {!editing && (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="fr-user1" label="First person">
            <EntitySelect id="fr-user1" kind="user" value={user1Id} onChange={setUser1} exclude={user2Id ? [user2Id] : []} />
          </FormField>
          <FormField id="fr-user2" label="Second person">
            <EntitySelect id="fr-user2" kind="user" value={user2Id} onChange={setUser2} exclude={user1Id ? [user1Id] : []} />
          </FormField>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="fr-requester" label="Who sent the request">
          <StatusSelect
            id="fr-requester"
            value={requester}
            onChange={setRequester}
            options={[
              { value: "user1", label: u1 ? fullName(u1) : "First person" },
              { value: "user2", label: u2 ? fullName(u2) : "Second person" },
            ]}
          />
        </FormField>
        <FormField id="fr-status" label="Status">
          <StatusSelect
            id="fr-status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "PENDING", label: "Pending" },
              { value: "ACCEPTED", label: "Accepted" },
              { value: "REFUSED", label: "Refused" },
              { value: "CANCELED", label: "Canceled" },
            ]}
          />
        </FormField>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </FormDialog>
  );
}

// ── Invitation ──────────────────────────────────────────────────────────────
interface InvitationProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  invitation?: Invitation;
  defaults?: { eventId?: number; senderId?: number };
}

export function InvitationFormDialog(props: InvitationProps) {
  if (!props.open) return null;
  return <InvitationForm {...props} />;
}

function InvitationForm({ open, onOpenChange, invitation, defaults }: InvitationProps) {
  const { db, create, update } = useStore();
  const { syncParticipation } = useDomain();
  const [eventId, setEventId] = useState<number | null>(invitation?.eventId ?? defaults?.eventId ?? null);
  const event = db?.events.find((e) => e.id === eventId);
  const [senderId, setSenderId] = useState<number | null>(invitation?.senderId ?? defaults?.senderId ?? event?.creatorId ?? null);
  const [receiverId, setReceiverId] = useState<number | null>(invitation?.receiverId ?? null);
  const [status, setStatus] = useState<ResponseStatus>(invitation?.status ?? "PENDING");
  const [error, setError] = useState<string | null>(null);
  const fail = (message: string) => {
    setError(message);
    return false;
  };

  const submit = () => {
    if (!eventId || !senderId || !receiverId) return fail("Choose the event, the sender and the receiver.");
    if (senderId === receiverId) return fail("The sender and receiver must be different people.");
    const duplicate = db?.invitations.some((i) => i.id !== invitation?.id && i.eventId === eventId && i.receiverId === receiverId);
    if (duplicate) return fail("This person is already invited to that event.");

    const respondedAt = respondedAtFor(status, invitation?.status, invitation?.respondedAt);
    if (invitation) {
      update("invitations", invitation.id, { eventId, senderId, receiverId, status, respondedAt });
      toast.success("Invitation updated");
    } else {
      create("invitations", { eventId, senderId, receiverId, status, createdAt: new Date().toISOString(), respondedAt });
      toast.success("Invitation sent");
    }
    syncParticipation(receiverId, eventId, "INVITATION", status);
    return true;
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={invitation ? `Edit invitation #${invitation.id}` : "Send invitation"}
      description="Accepting an invitation adds the receiver to the event's participants."
      submitLabel={invitation ? "Save changes" : "Send invitation"}
      onSubmit={submit}
    >
      <FormField id="inv-event" label="Event">
        <EntitySelect
          id="inv-event"
          kind="event"
          value={eventId}
          onChange={(id) => {
            setEventId(id);
            const ev = db?.events.find((e) => e.id === id);
            if (ev && !senderId) setSenderId(ev.creatorId);
          }}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="inv-sender" label="Sender">
          <EntitySelect id="inv-sender" kind="user" value={senderId} onChange={setSenderId} />
        </FormField>
        <FormField id="inv-receiver" label="Receiver">
          <EntitySelect id="inv-receiver" kind="user" value={receiverId} onChange={setReceiverId} exclude={senderId ? [senderId] : []} />
        </FormField>
      </div>
      <FormField id="inv-status" label="Status">
        <StatusSelect id="inv-status" value={status} onChange={setStatus} options={RESPONSE_OPTIONS} />
      </FormField>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </FormDialog>
  );
}

// ── Event request ───────────────────────────────────────────────────────────
interface RequestProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  request?: EventRequest;
  defaults?: { eventId?: number };
}

export function RequestFormDialog(props: RequestProps) {
  if (!props.open) return null;
  return <RequestForm {...props} />;
}

function RequestForm({ open, onOpenChange, request, defaults }: RequestProps) {
  const { db, create, update } = useStore();
  const { syncParticipation } = useDomain();
  const [userId, setUserId] = useState<number | null>(request?.userId ?? null);
  const [eventId, setEventId] = useState<number | null>(request?.eventId ?? defaults?.eventId ?? null);
  const [status, setStatus] = useState<ResponseStatus>(request?.status ?? "PENDING");
  const [error, setError] = useState<string | null>(null);
  const fail = (message: string) => {
    setError(message);
    return false;
  };

  const submit = () => {
    if (!userId || !eventId) return fail("Choose the person and the event.");
    const event = db?.events.find((e) => e.id === eventId);
    if (event?.creatorId === userId) return fail("The creator doesn't need to request their own event.");
    const duplicate = db?.requests.some((r) => r.id !== request?.id && r.eventId === eventId && r.userId === userId);
    if (duplicate) return fail("This person already has a request for that event.");

    const respondedAt = respondedAtFor(status, request?.status, request?.respondedAt);
    if (request) {
      update("requests", request.id, { userId, eventId, status, respondedAt });
      toast.success("Request updated");
    } else {
      create("requests", { userId, eventId, status, requestedAt: new Date().toISOString(), respondedAt });
      toast.success("Request created");
    }
    syncParticipation(userId, eventId, "REQUEST", status);
    return true;
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={request ? `Edit request #${request.id}` : "Create join request"}
      description="Accepting a request adds the person to the event's participants."
      submitLabel={request ? "Save changes" : "Create request"}
      onSubmit={submit}
    >
      <FormField id="req-user" label="Person asking to join">
        <EntitySelect id="req-user" kind="user" value={userId} onChange={setUserId} />
      </FormField>
      <FormField id="req-event" label="Event">
        <EntitySelect id="req-event" kind="event" value={eventId} onChange={setEventId} />
      </FormField>
      <FormField id="req-status" label="Status">
        <StatusSelect id="req-status" value={status} onChange={setStatus} options={RESPONSE_OPTIONS} />
      </FormField>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </FormDialog>
  );
}

// ── Participation ───────────────────────────────────────────────────────────
interface ParticipationProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  participation?: Participation;
  defaults?: { eventId?: number };
}

export function ParticipationFormDialog(props: ParticipationProps) {
  if (!props.open) return null;
  return <ParticipationForm {...props} />;
}

function ParticipationForm({ open, onOpenChange, participation, defaults }: ParticipationProps) {
  const { db, create, update } = useStore();
  const [userId, setUserId] = useState<number | null>(participation?.userId ?? null);
  const [eventId, setEventId] = useState<number | null>(participation?.eventId ?? defaults?.eventId ?? null);
  const [source, setSource] = useState<ParticipationSource>(participation?.source ?? "ADMIN");
  const [attendance, setAttendance] = useState<Attendance>(participation?.attendance ?? "GOING");
  const [error, setError] = useState<string | null>(null);
  const fail = (message: string) => {
    setError(message);
    return false;
  };

  const submit = () => {
    if (!userId || !eventId) return fail("Choose the person and the event.");
    const duplicate = db?.participations.some((p) => p.id !== participation?.id && p.eventId === eventId && p.userId === userId);
    if (duplicate) return fail("This person already takes part in that event.");

    if (participation) {
      update("participations", participation.id, { userId, eventId, source, attendance });
      toast.success("Participation updated");
    } else {
      create("participations", { userId, eventId, source, attendance, joinedAt: new Date().toISOString() });
      toast.success("Participant added");
    }
    return true;
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={participation ? `Edit participation #${participation.id}` : "Add participant"}
      submitLabel={participation ? "Save changes" : "Add participant"}
      onSubmit={submit}
    >
      <FormField id="par-user" label="Person">
        <EntitySelect id="par-user" kind="user" value={userId} onChange={setUserId} />
      </FormField>
      <FormField id="par-event" label="Event">
        <EntitySelect id="par-event" kind="event" value={eventId} onChange={setEventId} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="par-source" label="How they joined">
          <StatusSelect
            id="par-source"
            value={source}
            onChange={setSource}
            options={[
              { value: "ADMIN", label: "Added by admin" },
              { value: "INVITATION", label: "Invitation" },
              { value: "REQUEST", label: "Request" },
              { value: "CREATOR", label: "Host" },
            ]}
          />
        </FormField>
        <FormField id="par-attendance" label="Attendance">
          <StatusSelect
            id="par-attendance"
            value={attendance}
            onChange={setAttendance}
            options={[
              { value: "GOING", label: "Going" },
              { value: "ATTENDED", label: "Attended" },
              { value: "NO_SHOW", label: "No-show" },
            ]}
          />
        </FormField>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </FormDialog>
  );
}
