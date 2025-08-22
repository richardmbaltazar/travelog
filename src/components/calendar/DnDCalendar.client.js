// src/components/calendar/DnDCalendar.client.js
'use client';

import { Calendar, momentLocalizer } from 'react-big-calendar';
import withDragAndDrop from 'react-big-calendar/lib/addons/dragAndDrop';
import moment from 'moment';

import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';

const localizer = momentLocalizer(moment);
const DragCalendar = withDragAndDrop(Calendar);

export default function DnDCalendar(props) {
  // Provide the localizer here so callers don’t have to
  return <DragCalendar localizer={localizer} {...props} />;
}
