import Basic from './settings/Basic'
import Player from './settings/Player'
import LyricDesktop from './settings/LyricDesktop'
import Search from './settings/Search'
import List from './settings/List'
import Sync from './settings/Sync'
import Backup from './settings/Backup'
import Other from './settings/Other'
import Version from './settings/Version'
import About from './settings/About'

const screens = {
  basic: Basic,
  player: Player,
  lyric_desktop: LyricDesktop,
  search: Search,
  list: List,
  sync: Sync,
  backup: Backup,
  other: Other,
  version: Version,
  about: About,
}

export type SettingScreenIds = keyof typeof screens

export default function Main({ id }: { id: SettingScreenIds }) {
  const Screen = screens[id]
  return <Screen />
}
