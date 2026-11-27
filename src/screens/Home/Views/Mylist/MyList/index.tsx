import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { GlassSurface } from '@/components/common/GlassSurface'
import ListMenu, { type ListMenuType } from './ListMenu'
import ListNameEdit, { type ListNameEditType } from './ListNameEdit'
import List from './List'
import ListImportExport, { type ListImportExportType } from './ListImportExport'
import { handleRemove, handleSync } from './listAction'
import ListMusicSort, { type ListMusicSortType } from './ListMusicSort'
import DuplicateMusic, { type DuplicateMusicType } from './DuplicateMusic'

export default () => {
  const [visible, setVisible] = useState(false)
  const listMenuRef = useRef<ListMenuType>(null)
  const listNameEditRef = useRef<ListNameEditType>(null)
  const listMusicSortRef = useRef<ListMusicSortType>(null)
  const duplicateMusicRef = useRef<DuplicateMusicType>(null)
  const listImportExportRef = useRef<ListImportExportType>(null)

  useEffect(() => {
    let isInited = false
    const changeVisible = (visibleList: boolean) => {
      if (visibleList && !isInited) {
        requestAnimationFrame(() => {
          setVisible(true)
        })
        isInited = true
      }
    }
    global.app_event.on('changeLoveListVisible', changeVisible)

    return () => {
      global.app_event.off('changeLoveListVisible', changeVisible)
    }
  }, [])

  return (
    visible
      ? (
          <View style={styles.outer}>
            <GlassSurface variant="drawer" borderRadius={24} blurRadius={26} liveBlur style={styles.glass}>
              <List onShowMenu={(info, position) => listMenuRef.current?.show(info, position)} />
            </GlassSurface>
            <ListNameEdit ref={listNameEditRef} />
            <ListMusicSort ref={listMusicSortRef} />
            <DuplicateMusic ref={duplicateMusicRef} />
            <ListImportExport ref={listImportExportRef} />
            <ListMenu
              ref={listMenuRef}
              onNew={index => listNameEditRef.current?.showCreate(index)}
              onRename={info => listNameEditRef.current?.show(info)}
              onSort={info => listMusicSortRef.current?.show(info)}
              onDuplicateMusic={info => duplicateMusicRef.current?.show(info)}
              onImport={(info, position) => listImportExportRef.current?.import(info, position)}
              onExport={(info, position) => listImportExportRef.current?.export(info, position)}
              onRemove={info => { handleRemove(info) }}
              onSync={info => { handleSync(info) }}
              onSelectLocalFile={(info, position) => listImportExportRef.current?.selectFile(info, position)}
            />
          </View>
        )
      : null
  )
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 148,
  },
  glass: {
    flex: 1,
    paddingVertical: 6,
  },
})
