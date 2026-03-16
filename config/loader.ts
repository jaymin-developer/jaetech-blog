import { readFileSync } from 'fs'
import { join } from 'path'
import yaml from 'js-yaml'

export interface CategoryConfig {
  label: string
  unsplash_keywords: string[]
  default_image: string
  prompt_focus: string
}

export interface ScheduleConfig {
  posts_per_day: number
  rotation: Record<string, string[]>
}

export interface GenerationConfig {
  min_length_chars: number
  max_length_chars: number
  tone: string
  include_disclaimer: boolean
  include_faq: boolean
  heading_structure: string
}

export interface ImageConfig {
  source: string
  width: number
  height: number
}

export interface BlogConfig {
  blog: {
    name: string
    description: string
    base_url: string
    language: string
    author: { name: string; description: string }
  }
  categories: Record<string, CategoryConfig>
  schedule: ScheduleConfig
  generation: GenerationConfig
  images: ImageConfig
}

let _config: BlogConfig | null = null

export const loadConfig = (): BlogConfig => {
  if (_config) return _config
  const configPath = join(process.cwd(), 'config', 'blog-config.yml')
  const raw = readFileSync(configPath, 'utf8')
  _config = yaml.load(raw) as BlogConfig
  return _config
}

export const getTodayCategories = (config: BlogConfig): string[] => {
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
  const today = days[new Date().getDay()]
  return config.schedule.rotation[today] ?? config.schedule.rotation['monday']
}
