import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Layout from 'components/shared/Layout/Layout';
import SectionHeading from 'components/shared/SectionHeading/SectionHeading';
import {
  getFestivalSchedule,
  type FestivalScheduleEvent,
} from 'lib/notifications';
import {
  darkGreen,
  fontSecondary,
  fontSecondaryBold,
  lightGreen,
  white,
} from 'utils/style-variables';

type ScheduleDay = {
  key: string;
  label: string;
  events: FestivalScheduleEvent[];
};

function groupEventsByDay(events: FestivalScheduleEvent[]) {
  return events.reduce<ScheduleDay[]>((days, event) => {
    const startAt = new Date(event.startAt);
    const scheduleDay = new Date(startAt);

    if (startAt.getHours() < 2) {
      scheduleDay.setDate(scheduleDay.getDate() - 1);
    }

    const key = `${scheduleDay.getFullYear()}-${scheduleDay.getMonth()}-${scheduleDay.getDate()}`;
    const currentDay = days[days.length - 1];

    if (currentDay?.key === key) {
      currentDay.events.push(event);
      return days;
    }

    days.push({
      key,
      label: scheduleDay.toLocaleDateString([], { weekday: 'long' }),
      events: [event],
    });
    return days;
  }, []);
}

export default function Schedule() {
  const [events, setEvents] = useState<FestivalScheduleEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    getFestivalSchedule()
      .then(setEvents)
      .catch(() => setHasError(true))
      .finally(() => setIsLoading(false));
  }, []);

  const scheduleDays = groupEventsByDay(events);

  return (
    <Layout scroll paddingHorizontal={0}>
      <SectionHeading isBlue>Schedule</SectionHeading>

      {isLoading ? (
        <ActivityIndicator color={darkGreen} style={styles.message} />
      ) : null}
      {hasError ? (
        <Text style={styles.message}>The schedule is unavailable.</Text>
      ) : null}
      {!isLoading && !hasError && !events.length ? (
        <Text style={styles.message}>The schedule will appear here.</Text>
      ) : null}

      <View style={styles.list}>
        {scheduleDays.map(day => (
          <View key={day.key} style={styles.daySection}>
            <Text style={styles.dayHeading}>{day.label}</Text>
            <View style={styles.dayEvents}>
              {day.events.map(event => {
                const startAt = new Date(event.startAt);

                return (
                  <View key={event.id} style={styles.event}>
                    <View style={styles.timeColumn}>
                      <Text
                        style={styles.time}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.85}
                      >
                        {startAt.toLocaleTimeString([], {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                    <View style={styles.eventCopy}>
                      <Text style={styles.eventName}>{event.eventName}</Text>
                      {event.artist && event.artist !== event.eventName ? (
                        <Text style={styles.artist}>{event.artist}</Text>
                      ) : null}
                      <Text style={styles.details}>
                        {[event.location, event.eventType]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </View>
    </Layout>
  );
}

const styles = StyleSheet.create({
  list: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 16,
    gap: 28,
  },
  daySection: {
    gap: 10,
  },
  dayHeading: {
    color: darkGreen,
    fontFamily: fontSecondaryBold,
    fontSize: 26,
  },
  dayEvents: {
    gap: 10,
  },
  event: {
    minHeight: 92,
    flexDirection: 'row',
    backgroundColor: darkGreen,
  },
  timeColumn: {
    width: 116,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: lightGreen,
  },
  time: {
    color: darkGreen,
    fontFamily: fontSecondaryBold,
    fontSize: 18,
    marginTop: 2,
  },
  eventCopy: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  eventName: {
    color: white,
    fontFamily: fontSecondaryBold,
    fontSize: 19,
  },
  artist: {
    color: white,
    fontFamily: fontSecondary,
    fontSize: 15,
    marginTop: 3,
  },
  details: {
    color: lightGreen,
    fontFamily: fontSecondaryBold,
    fontSize: 13,
    marginTop: 6,
  },
  message: {
    color: darkGreen,
    fontFamily: fontSecondary,
    fontSize: 16,
    textAlign: 'center',
    marginVertical: 32,
  },
});
