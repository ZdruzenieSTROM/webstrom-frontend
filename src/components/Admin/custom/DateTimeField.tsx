import {FC} from 'react'
import {DateField, FieldProps} from 'react-admin'

export const DateTimeField: FC<FieldProps> = ({source}) => (
  <DateField
    source={source}
    showTime={true}
    locales="sk-SK"
    options={{
      timeZone: 'Europe/Bratislava',
      hourCycle: 'h23',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }}
  />
)
