
import React from 'react';
import { GeminiModel, StoryMode, Task, TaskStatus, TaskStage, ClassicStory, IPSource } from "./types";
import { BookOpen, Layers, Repeat, Globe, Users, Settings, LayoutDashboard, Database, FlaskConical, Archive, Library, Music, Sparkles, BookMarked, Crown } from 'lucide-react';

// 主导航项 (支持二级菜单)
export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  children?: NavItem[];
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'DASHBOARD', label: '工作台', icon: <LayoutDashboard size={20} /> },
  {
    id: 'CREATION',
    label: '创作中心',
    icon: <Globe size={20} />,
    children: [
      { id: 'MODE_A', label: '🌟 原创工坊', icon: <Sparkles size={16} /> },
      { id: 'MODE_B', label: '📚 系列创作', icon: <Users size={16} /> },
      { id: 'MODE_C', label: '🏛️ 文化传承', icon: <BookMarked size={16} /> },
      { id: 'MODE_SCIENCE_SELECT', label: '🔬 科学剧场', icon: <FlaskConical size={16} /> },
      { id: 'MODE_D', label: '🚀 出海工坊', icon: <Globe size={16} /> },
    ]
  },
  { id: 'QUEUE', label: '任务队列', icon: <Layers size={20} /> },
  {
    id: 'SETTINGS',
    label: '系统设置',
    icon: <Settings size={20} />,
    children: [
      { id: 'SETTINGS_API', label: 'API 配置', icon: <Settings size={16} /> },
      { id: 'SETTINGS_AUDIO', label: '音频工作台', icon: <Music size={16} /> },
      { id: 'SETTINGS_PROMPT', label: 'Prompt 实验室', icon: <FlaskConical size={16} /> },
    ]
  },
];

// 设置页内的子页面配置
export const SETTINGS_TABS = [
  { id: 'api', label: 'API 配置', icon: <Settings size={16} /> },
  { id: 'audio', label: '音频工作台', icon: <Music size={16} /> },
  { id: 'prompt_lab', label: 'Prompt 实验室', icon: <FlaskConical size={16} /> },
];

// 内置文化画像的国家 (共15个)
export const COUNTRIES = [
  "中国 (China)",
  "美国 (USA)",
  "英国 (UK)",
  "日本 (Japan)",
  "韩国 (South Korea)",
  "意大利 (Italy)",
  "西班牙 (Spain)",
  "马来西亚 (Malaysia)",
  "法国 (France)",
  "德国 (Germany)",
  "俄罗斯 (Russia)",
  "印度 (India)",
  "加拿大 (Canada)",
  "巴西 (Brazil)",
  "澳大利亚 (Australia)",
];

// 手动输入目标市场的标识符
export const CUSTOM_COUNTRY_OPTION = "✏️ 手动输入目标市场...";

export const AGE_GROUPS = [
  "3-5 岁 (幼儿启蒙)",
  "6-8 岁 (小学低年级)",
  "9-12 岁 (青少年)"
];

export const MODELS = [
  { value: GeminiModel.AUTO, label: 'Auto (系统智能调度)' },
  { value: GeminiModel.FLASH_25, label: 'Gemini 2.5 Flash (快速/经济)' },
  { value: GeminiModel.PRO_25, label: 'Gemini 2.5 Pro (逻辑增强)' },
  { value: GeminiModel.PRO_30_PREVIEW, label: 'Gemini 3.0 Pro 预览版 (最高质量/推荐)', default: true },
];

export const IP_SOURCE_OPTIONS = [
  { value: IPSource.AI_GENERATED, label: 'AI 自动生成', description: '系统根据主题自动创建 IP 设定' },
  { value: IPSource.USER_DEFINED, label: '用户自定义', description: '输入你自己的角色和世界观设定' },
];

export const MODE_INFO = {
  [StoryMode.A_INDEPENDENT]: {
    label: '🌟 原创工坊',
    description: '批量生成多主题原创故事，最大化题材多样性。',
    color: 'indigo'
  },
  [StoryMode.B_IP_SERIES]: {
    label: '📚 系列创作',
    description: '围绕同一 IP/角色创作连续剧集，保持世界观一致。',
    color: 'pink'
  },
  [StoryMode.C_CLASSIC]: {
    label: '🏛️ 文化传承',
    description: '改编经典民间故事和传统文化，传承文化精髓。',
    color: 'amber'
  }
};

// 科普模式预设模板
export interface ScienceTemplate {
  id: string;
  name: string;
  description: string;
  icon: string; // emoji
  defaultInput: string;
  defaultQuantity: number;
  defaultAgeGroup: string;
}

export const SCIENCE_TEMPLATES: ScienceTemplate[] = [
  {
    id: 'idiom_chain',
    name: '成语接龙',
    description: '首尾字相连的成语故事系列',
    icon: '🔗',
    defaultInput: '成语接龙大乱斗，按接龙顺序编排，每个成语一个故事，讲述成语背后的典故和现代应用',
    defaultQuantity: 30,
    defaultAgeGroup: '6-8 岁 (小学低年级)'
  },
  {
    id: 'why_100k',
    name: '十万个为什么',
    description: '回答孩子好奇心的科学小故事',
    icon: '❓',
    defaultInput: '十万个为什么系列，用故事形式回答儿童常见的科学问题，如"为什么天是蓝色的""为什么鱼在水里能呼吸"',
    defaultQuantity: 30,
    defaultAgeGroup: '6-8 岁 (小学低年级)'
  },
  {
    id: 'famous_people',
    name: '名人故事',
    description: '中外名人的励志成长故事',
    icon: '👤',
    defaultInput: '名人故事系列，讲述科学家、艺术家、发明家的童年故事和成长经历，启发孩子追求梦想',
    defaultQuantity: 20,
    defaultAgeGroup: '9-12 岁 (青少年)'
  },
  {
    id: 'tang_poetry',
    name: '唐诗故事',
    description: '用故事演绎唐诗意境',
    icon: '📜',
    defaultInput: '唐诗故事系列，选取经典唐诗，用故事形式演绎诗中的意境和情感，帮助孩子理解诗歌之美',
    defaultQuantity: 20,
    defaultAgeGroup: '6-8 岁 (小学低年级)'
  }
];

// Agent role information for Prompt Lab
export const AGENT_ROLES = [
  { id: 'culture_consultant', name: 'Culture Consultant', model: GeminiModel.PRO_30_PREVIEW, description: '提供文化背景分析' },
  { id: 'entropy_planner', name: 'Entropy Planner', model: GeminiModel.PRO_30_PREVIEW, description: '(Mode A) 规划不重复的大纲' },
  { id: 'outline_critic', name: 'Outline Critic', model: GeminiModel.PRO_30_PREVIEW, description: '大纲安全与文化审核' },
  { id: 'variety_manager', name: 'Variety Manager', model: GeminiModel.PRO_30_PREVIEW, description: '(Mode B) 规划系列场景' },
  { id: 'heritage_retriever', name: 'Heritage Retriever', model: GeminiModel.PRO_30_PREVIEW, description: '(Mode C) 检索经典故事' },
  { id: 'bible_generator', name: 'Bible Generator', model: GeminiModel.PRO_30_PREVIEW, description: '(Mode B) 生成 IP 世界观' },
  { id: 'ip_analyst', name: 'IP Analyst', model: GeminiModel.PRO_30_PREVIEW, description: '(Mode B) 解析用户 IP 设定' },
  { id: 'hook_driven_writer', name: 'Hook-Driven Writer', model: GeminiModel.PRO_30_PREVIEW, description: '(Mode A) 撰写正文草稿' },
  { id: 'sitcom_writer', name: 'Sitcom Writer', model: GeminiModel.PRO_30_PREVIEW, description: '(Mode B) 撰写系列故事' },
  { id: 'faithful_reteller', name: 'Faithful Reteller', model: GeminiModel.PRO_30_PREVIEW, description: '(Mode C) 忠实重述经典' },
  { id: 'localization_expert', name: 'Localization Expert', model: GeminiModel.PRO_30_PREVIEW, description: '本地化润色' },
  { id: 'qa_inspector', name: 'Final QA Inspector', model: GeminiModel.PRO_30_PREVIEW, description: '终审质检' },
  { id: 'translator_annotator', name: 'Translator & Annotator', model: GeminiModel.PRO_30_PREVIEW, description: '生成中文翻译和注释' },
];

// Mock Data
export const RECENT_TASKS: Task[] = [
  {
    id: 'T-1023',
    name: 'Panda BoBo Adventures',
    mode: StoryMode.B_IP_SERIES,
    targetCountry: '美国',
    progress: 50,
    total: 50,
    status: TaskStatus.COMPLETED,
    stage: TaskStage.DONE,
    createdAt: '2023-10-27 09:30'
  },
  {
    id: 'T-1024',
    name: 'Arabian Nights Retold',
    mode: StoryMode.C_CLASSIC,
    targetCountry: '沙特阿拉伯',
    progress: 12,
    total: 20,
    status: TaskStatus.PROCESSING,
    stage: TaskStage.WRITING,
    createdAt: '2023-10-27 10:15'
  },
  {
    id: 'T-1025',
    name: 'Space Explorers',
    mode: StoryMode.A_INDEPENDENT,
    targetCountry: '巴西',
    progress: 0,
    total: 100,
    status: TaskStatus.PENDING_ACTION, // Waiting for outline approval
    stage: TaskStage.OUTLINE_GEN,
    createdAt: '2023-10-27 11:00'
  }
];

export const MOCK_STORY_CONTENT = {
  title: "A Tarde Fria em Estocolmo",
  targetLang: "O pequeno urso Lars estava animado. Hoje era dia de Fika com sua avó. Ele colocou seu cachecol vermelho e correu pela floresta coberta de neve. O cheiro de bolinhos de canela enchia o ar.",
  sourceLang: "小熊拉斯很兴奋。今天是和奶奶一起 Fika 的日子。他围上红色的围巾，跑过白雪覆盖的森林。肉桂卷的香气弥漫在空气中。",
  annotations: [
    { term: "Fika", explanation: "瑞典传统习俗，指喝咖啡吃甜点的休息时间，强调慢生活和社交。", index: 32 }
  ]
};

// Sample classic stories for Mode C
export const SAMPLE_CLASSIC_STORIES: ClassicStory[] = [
  {
    id: 'CLASSIC-USA-1',
    title: 'The Tortoise and the Hare / 龟兔赛跑',
    titleOriginal: 'The Tortoise and the Hare',
    titleChinese: '龟兔赛跑',
    origin: 'USA/Aesop',
    synopsis: 'A slow tortoise challenges a fast hare to a race.',
    synopsisChinese: '慢吞吞的乌龟向快如闪电的兔子发起挑战。自负的兔子中途睡着了，而坚持不懈的乌龟最终赢得了比赛。',
    selectionReason: '经典寓言故事，教导孩子坚持不懈的重要性，语言简洁适合儿童阅读。',
    moralLesson: 'Slow and steady wins the race.',
    publicDomain: true
  },
  {
    id: 'CLASSIC-BRAZIL-1',
    title: 'Saci-Pererê / 萨西佩雷雷',
    titleOriginal: 'Saci-Pererê',
    titleChinese: '萨西佩雷雷',
    origin: 'Brazil',
    synopsis: 'A one-legged trickster boy with a magical red cap.',
    synopsisChinese: '萨西是一个独腿的淘气男孩，戴着一顶神奇的红帽子，喜欢在森林中恶作剧。他是巴西民间传说中最受欢迎的角色之一。',
    selectionReason: '巴西最著名的民间故事角色，富有当地文化特色，充满想象力和趣味。',
    moralLesson: 'Respect nature and local folklore.',
    publicDomain: true
  },
  {
    id: 'CLASSIC-JAPAN-1',
    title: 'Momotaro (Peach Boy) / 桃太郎',
    titleOriginal: 'Momotaro (Peach Boy)',
    titleChinese: '桃太郎',
    origin: 'Japan',
    synopsis: 'A boy born from a peach goes on a quest to defeat demons.',
    synopsisChinese: '从桃子中诞生的男孩桃太郎，与他的动物朋友们一起踏上征程，打败了邪恶的鬼怪，成为日本最受欢迎的民间英雄。',
    selectionReason: '日本最知名的儿童故事，展现勇气和友谊的力量，教育意义深远。',
    moralLesson: 'Courage and friendship overcome evil.',
    publicDomain: true
  },
  {
    id: 'CLASSIC-ARABIA-1',
    title: 'Aladdin and the Magic Lamp / 阿拉丁神灯',
    titleOriginal: 'Aladdin and the Magic Lamp',
    titleChinese: '阿拉丁神灯',
    origin: 'Saudi Arabia / One Thousand and One Nights',
    synopsis: 'A poor young man discovers a magic lamp with a powerful genie inside.',
    synopsisChinese: '贫穷的年轻人阿拉丁发现了一盏神奇的油灯，灯中住着一位强大的精灵。凭借智慧和善良，阿拉丁最终赢得了公主的芳心。',
    selectionReason: '《一千零一夜》中最经典的故事之一，充满奇幻色彩，展现智慧战胜邪恶的主题。',
    moralLesson: 'True wealth comes from within.',
    publicDomain: true
  },
  {
    id: 'CLASSIC-FRANCE-1',
    title: 'Cinderella / 灰姑娘',
    titleOriginal: 'Cinderella',
    titleChinese: '灰姑娘',
    origin: 'France / Charles Perrault',
    synopsis: 'A mistreated girl attends a royal ball with help from her fairy godmother.',
    synopsisChinese: '善良的灰姑娘在神仙教母的帮助下参加了皇家舞会，在午夜钟声敲响前留下了水晶鞋，最终与王子幸福地生活在一起。',
    selectionReason: '全球最受欢迎的童话故事之一，传递善良和美德必将得到回报的积极价值观。',
    moralLesson: 'Kindness and virtue are rewarded.',
    publicDomain: true
  }
];