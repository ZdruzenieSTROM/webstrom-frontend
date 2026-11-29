import {Publication, PublicationTypes} from '@/types/api/competition'

// BE convention: LEAFLET (id=4) is overloaded - order=1 is the season magazine ("Časopis"),
// order=2 is solutions of series 1 and order=3 is solutions of series 2. PublicationTypes.SOLUTIONS
// exists in the schema but is intentionally unused here.
export const MAGAZINE_ORDER = 1

export const getLeafletPublication = (publications: Publication[] | undefined, order: number) =>
  publications?.find(
    (publication) => publication.publication_type === PublicationTypes.LEAFLET.id && publication.order === order,
  )
