import { createStyle } from '@/utils/tools'

export default createStyle({
  container: {
    paddingTop: 10,
    paddingLeft: 16,
    paddingRight: 16,
    paddingBottom: 14,
    alignItems: 'flex-start',
  },
  label: {
    width: 50,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  content: {
    flexGrow: 0,
    flexShrink: 1,
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    marginTop: 6,
  },
  list: {
    flexGrow: 0,
    flexShrink: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingTop: 6,
  },
})
