import { forwardRef, useImperativeHandle, useRef } from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'

import { GlassSurface } from '@/components/common/GlassSurface'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import SourceSelector, {
  type SourceSelectorType as _SourceSelectorType,
  type SourceSelectorProps as _SourceSelectorProps,
} from '@/components/SourceSelector'
import songlistState, { type Source, type InitState } from '@/store/songlist/state'

type Sources = Readonly<InitState['sources']>
type SourceSelectorCommonProps = _SourceSelectorProps<Sources>
type SourceSelectorCommonType = _SourceSelectorType<Sources>

export interface SourceSelectorProps {
  onSourceChange: SourceSelectorCommonProps['onSourceChange']
  style?: ViewStyle
}

export interface SourceSelectorType {
  setSource: (source: Source) => void
}

export default forwardRef<SourceSelectorType, SourceSelectorProps>(({ style, onSourceChange }, ref) => {
  const sourceSelectorRef = useRef<SourceSelectorCommonType>(null)
  const theme = useTheme()

  useImperativeHandle(ref, () => ({
    setSource(source) {
      sourceSelectorRef.current?.setSourceList(songlistState.sources, source)
    },
  }), [])

  return (
    <View style={StyleSheet.compose(styles.selector, style)}>
      <GlassSurface variant="pill" borderRadius={17} liveBlur={false} glowColor={theme['c-primary']} glowIntensity={0.38} style={styles.pill}>
        <SourceSelector ref={sourceSelectorRef} onSourceChange={onSourceChange} center fontSize={12.5} />
      </GlassSurface>
    </View>
  )
})

const styles = createStyle({
  selector: {
    justifyContent: 'center',
  },
  pill: {
    height: 34,
  },
})
