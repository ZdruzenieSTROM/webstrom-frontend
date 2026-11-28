import {FC} from 'react'
import {ArrayInput, FormTab, maxLength, required, SimpleFormIterator, TextInput} from 'react-admin'

import {LinkWarningTextInput} from '@/components/Admin/custom/LinkWarningTextInput'
import {MyCreate} from '@/components/Admin/custom/MyCreate'
import {MyCreateToolbar} from '@/components/Admin/custom/MyCreateToolbar'
import {MyDateTimeInput} from '@/components/Admin/custom/MyDateTimeInput'
import {MyTabbedForm} from '@/components/Admin/custom/MyTabbedForm'
import {PostPreview} from '@/components/Admin/custom/PostPreview'
import {SitesCheckboxInput} from '@/components/Admin/custom/SitesCheckboxInput'
import {validateDateAfter} from '@/utils/validateDateAfter'

export const PostCreate: FC = () => {
  return (
    <MyCreate>
      <MyTabbedForm toolbar={<MyCreateToolbar />}>
        <FormTab label="content.labels.general">
          <TextInput source="caption" validate={required()} />
          <LinkWarningTextInput source="short_text" validate={maxLength(200)} />
          <LinkWarningTextInput source="details" multiline helperText="content.helpers.markdown" />
          {/* <MyDateTimeInput source="added_at" disabled /> */}
          <MyDateTimeInput source="visible_after" validate={required()} />
          <MyDateTimeInput source="visible_until" validate={[required(), validateDateAfter('visible_after')]} />
          <SitesCheckboxInput source="sites" validate={required()} />
        </FormTab>
        <FormTab label="content.labels.links">
          <ArrayInput source="links" defaultValue={[]}>
            <SimpleFormIterator>
              <TextInput source="caption" validate={required()} />
              <TextInput source="url" validate={required()} />
            </SimpleFormIterator>
          </ArrayInput>
        </FormTab>
        <FormTab label="content.labels.preview">
          <PostPreview />
        </FormTab>
      </MyTabbedForm>
    </MyCreate>
  )
}
