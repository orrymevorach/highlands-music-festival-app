const NOTIFICATIONS_API_URL = (
  process.env.EXPO_PUBLIC_NOTIFICATIONS_API_URL ||
  'https://highlandsmusicfestival.ca'
).replace(/\/$/, '');

export type FestivalScheduleEvent = {
  id: string;
  eventName: string;
  startAt: string;
  location: string;
  artist: string;
  eventType: string;
};

export async function getFestivalSchedule() {
  const response = await fetch(
    `${NOTIFICATIONS_API_URL}/api/highlands-app/festival-schedule-feed`,
  );

  if (!response.ok) {
    throw new Error('Unable to load festival schedule');
  }

  const { schedule } = await response.json();
  return schedule as FestivalScheduleEvent[];
}
