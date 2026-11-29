// react-admin dava v file inpute novy upload ako `{rawFile}`, existujuci subor ako jeho URL a subor
// odstraneny cez ⊖ ako `null`. Admin posiela PATCH, takze vynechany kluc subor na BE ponecha, kym
// prazdny string ho BE (pri fieldoch, co povoluju null) zmaze - preto ho posielame len pri odstraneni.
// Prazdny subor pride z BE tiez ako `null`, takze pri editacii ide ako "" a ostane prazdny;
// `undefined` je len pri vytvarani, ked field nikto nenastavil.
export type FileInputValue = {rawFile: File} | string | null | undefined

export const appendFileField = (formData: FormData, key: string, value: FileInputValue) => {
  if (value && typeof value === 'object') formData.append(key, value.rawFile)
  else if (value === null) formData.append(key, '')
}
