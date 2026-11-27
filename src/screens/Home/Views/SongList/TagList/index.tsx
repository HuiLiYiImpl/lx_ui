import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { GlassSurface } from '@/components/common/GlassSurface'
import { type Source } from '@/store/songlist/state'
import List, { type ListProps, type ListType } from './List'

export default () => {
  const [visible, setVisible] = useState(false)
  const listRef = useRef<ListType>(null)

  useEffect(() => {
    let isInited = false
    const handleShow = (source: Source, id: string) => {
      if (isInited) {
        listRef.current?.loadTag(source, id)
      } else {
        requestAnimationFrame(() => {
          setVisible(true)
          requestAnimationFrame(() => {
            listRef.current?.loadTag(source, id)
          })
        })
        isInited = true
      }
    }
    global.app_event.on('showSonglistTagList', handleShow)

    return () => {
      global.app_event.off('showSonglistTagList', handleShow)
    }
  }, [])

  const handleTagChange: ListProps['onTagChange'] = (name, id) => {
    global.app_event.hideSonglistTagList()
    requestAnimationFrame(() => {
      global.app_event.songlistTagInfoChange(name, id)
    })
  }

  return (
    visible
      ? (
          <View style={styles.outer}>
            <GlassSurface variant="drawer" borderRadius={24} blurRadius={26} liveBlur style={styles.glass}>
              <List ref={listRef} onTagChange={handleTagChange} />
            </GlassSurface>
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
