
export enum ViewState {
  DASHBOARD = 'DASHBOARD',
  CREATION = 'CREATION',         // 创作中心 (二级菜单父级)
  MODE_A = 'MODE_A',             // Mode A 详情页
  MODE_B = 'MODE_B',             // Mode B 详情页
  MODE_C = 'MODE_C',             // Mode C 详情页
  MODE_SCIENCE_SELECT = 'MODE_SCIENCE_SELECT', // Sci-Explorer 系列选择页
  MODE_SCIENCE = 'MODE_SCIENCE', // Sci-Explorer 详情页
  MODE_D = 'MODE_D',             // Mode D 批量本土化详情页
  SERIES_MANAGER = 'SERIES_MANAGER', // 系列管理
  QUEUE = 'QUEUE',
  // WORKBENCH removed - functionality merged into mode pages
  // ASSETS removed - merged into MODE_B
  SETTINGS = 'SETTINGS',         // 系统设置 (二级菜单父级)
  SETTINGS_API = 'SETTINGS_API', // API 配置
  SETTINGS_AUDIO = 'SETTINGS_AUDIO', // 音频工作台
  SETTINGS_PROMPT = 'SETTINGS_PROMPT', // Prompt 实验室
}

export enum StoryMode {
  A_INDEPENDENT = 'A_INDEPENDENT',
  B_IP_SERIES = 'B_IP_SERIES',
  C_CLASSIC = 'C_CLASSIC',
}

export enum TaskStatus {
  QUEUED = 'QUEUED',
  PROCESSING = 'PROCESSING',
  PENDING_ACTION = 'PENDING_ACTION', // User intervention needed (e.g., check outline)
  PENDING_IP_CONFIRM = 'PENDING_IP_CONFIRM', // Mode B: Waiting for user to confirm IP
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  PAUSED = 'PAUSED', // Circuit breaker triggered
}

export enum TaskStage {
  INIT = '初始化中',
  CULTURE_ANALYSIS = '文化顾问分析中',
  // Mode A stages
  OUTLINE_GEN = '大纲规划中',
  OUTLINE_REVIEW = '大纲审核中',
  DEDUP_CHECK = '历史查重中',
  WRITING = '正文创作中',
  LOCALIZATION = '本地化与翻译中',
  QA_CHECK = 'QA 终审中',
  // Mode A Universal stages
  BLUEPRINT_GEN = '蓝图提取中',
  BLUEPRINT_CONFIRM = '等待蓝图确认',
  KNOWLEDGE_PLANNING = '知识点规划中',
  KNOWLEDGE_VERIFY = '知识点验证中',
  KNOWLEDGE_CONFIRM = '等待知识点确认',
  CONTENT_GEN = '内容生成中',
  // Mode B specific stages
  IP_GENERATION = 'IP 世界观生成中',
  IP_ANALYSIS = 'IP 解析中',
  IP_CONFIRM = '等待 IP 确认',
  VARIETY_PLANNING = '系列场景规划中',
  SITCOM_WRITING = '系列故事创作中',
  CONSISTENCY_CHECK = 'IP 一致性检查中',
  // Mode C specific stages
  HERITAGE_RETRIEVAL = '经典故事检索中',
  LIST_REVIEW = '故事清单审核中',
  CLASSIC_RETELLING = '经典故事复现中',
  CLASSIC_QA = '复现质量审核中',
  // Common
  ANNOTATION = '生成中文注释中',
  DONE = '完成'
}

export enum GeminiModel {
  AUTO = 'Auto',
  FLASH_25 = 'gemini-2.5-flash',           // 2.5 Flash - 快速经济
  PRO_25 = 'gemini-2.5-pro',               // 2.5 Pro - 逻辑增强
  PRO_30_PREVIEW = 'gemini-3-pro-preview', // 3.0 Pro 预览版 [默认/推荐]
}

// IP Source for Mode B
export enum IPSource {
  AI_GENERATED = 'AI_GENERATED',
  USER_DEFINED = 'USER_DEFINED'
}

// Character Profile for IP Bible (Enhanced)
export interface CharacterProfile {
  name: string;
  appearance: string;
  personality: string;
  catchphrase?: string;
  backstory?: string;
  // Enhanced fields for deeper character
  coreTraits?: string[];         // 3-5 core personality traits
  flaws?: string[];              // 2-3 lovable flaws (conflict sources)
  skills?: string[];             // Things they're good at
  fears?: string[];              // Things they can overcome in stories
  favorites?: {
    food?: string;
    activity?: string;
    place?: string;
  };
}

// Character Relationship for richer dynamics
export interface CharacterRelationship {
  character1: string;
  character2: string;
  relationshipType: string;      // friend/rival/mentor/family
  dynamicTension?: string;       // tension point in relationship
  sharedHistory?: string;        // shared background
}

// World Building for expanded settings
export interface WorldBuilding {
  primaryLocation: string;        // Main stage
  secondaryLocations?: string[];  // 5-10 explorable locations
  worldRules?: string[];          // How the world works
  seasonalEvents?: string[];      // Holidays/seasonal events
  recurringElements?: string[];   // Recurring story elements
}

// Story Templates for variety
export interface StoryTemplates {
  conflictTypes?: string[];       // 10-15 conflict types
  emotionalArcs?: string[];       // Emotional arc patterns
  plotPatterns?: string[];        // Plot structure patterns
}

// Idea Bank for story seeds
export interface IdeaBank {
  episodeSeeds?: string[];        // 20-30 story seed ideas
  recurringGags?: string[];       // Reusable comedy bits
  runningJokes?: string[];        // Series-wide jokes
}

// IP Bible (Mode B) - Enhanced for 100+ stories
export interface IPBible {
  id: string;
  name: string;
  description: string;
  mainCharacter: CharacterProfile;
  supportingCharacters?: CharacterProfile[];
  // Enhanced fields
  characterRelationships?: CharacterRelationship[];
  worldBuilding?: WorldBuilding;
  storyTemplates?: StoryTemplates;
  ideaBank?: IdeaBank;
  // Legacy fields (kept for compatibility)
  worldSetting: string;
  themes: string[];
  targetCountry: string;
  targetAgeGroup: string;
  createdAt: string;
  updatedAt?: string;
}

// Story Style Types for differentiated writing
export type StoryType =
  | 'lyrical_tragedy'   // 唯美悲剧型：牺牲、救赎、凄美
  | 'adventure'         // 冒险行动型：打斗、闯关、胜利
  | 'satire_wit'        // 讽刺幽默型：虚荣、愚蠢、反转
  | 'growth'            // 励志成长型：磨难、蜕变、自我实现
  | 'animism'           // 万物有灵型：拟人化、微观视角
  | 'epic_myth'         // 史诗神话型：神、创世、牺牲、不朽
  | 'fable_wisdom'      // 寓言智慧型：道理、动物角色、智慧
  | 'dark_justice';     // 黑暗正义型：善恶对决、因果报应

// ============================================
// MODE A UNIVERSAL CONTENT WORKFLOW TYPES
// ============================================

// 知识领域 (Knowledge Domain)
export type KnowledgeDomain =
  | 'SCIENCE_TECH'       // 科技科学
  | 'NATURE_GEOGRAPHY'   // 自然地理
  | 'BODY_HEALTH'        // 人体健康
  | 'HISTORY_CULTURE'    // 历史文化
  | 'LITERATURE_POETRY'  // 文学诗词
  | 'ART_MUSIC'          // 艺术音乐
  | 'BIOGRAPHY'          // 人物传记
  | 'LIFE_SKILLS'        // 生活技能
  | 'SAFETY_PSYCHOLOGY'  // 安全心理
  | 'LANGUAGE'           // 语言学习
  | 'SPORTS_GAMES'       // 体育游戏
  | 'MIXED';             // 跨领域

// 输出格式 (Output Format)
export type OutputFormat =
  | 'QA_EXPLAINER'       // 问答解说
  | 'COLUMN_ARTICLE'     // 专栏短文
  | 'NARRATIVE_STORY'    // 叙事故事
  | 'ADVENTURE_LOG'      // 探险纪实
  | 'TIME_TRAVEL'        // 穿越剧情
  | 'CHAIN_STORY'        // 接龙串联
  | 'CASE_STUDY'         // 案例剧场
  | 'PERSONIFICATION'    // 拟人叙事
  | 'GALLERY_TOUR'       // 导览鉴赏
  | 'SKILL_GUIDE'        // 技能指南
  | 'SONG_RHYME'         // 歌谣韵律
  | 'ETYMOLOGY_STORY';   // 词源故事

// 排序规则类型
export type SequenceRuleType = 'chronological' | 'difficulty' | 'thematic' | 'chain' | 'custom';

export interface SequenceRule {
  type: SequenceRuleType;
  startDifficulty?: 'easy' | 'hard';
  groups?: string[];
  chainLogic?: string;
  customDescription?: string;
}

// 接龙规则
export interface ChainRule {
  type: 'idiom_chain' | 'story_chain' | 'custom';
  startingItem?: string;
  chainLogic: string;
}

// 系列角色
export interface SeriesCharacter {
  name: string;
  personality: string;
  catchphrases?: string[];
  relationship: string;  // 与读者的关系
}

// AI 推断设置
export interface InferredSettings {
  wordCountRange: [number, number];
  structureTemplate: string;
  narrativePerspective: string;
  factCheckRequired: boolean;
  toneStyle: string;
}

// 用户覆盖设置
export interface UserOverrides {
  wordCountRange?: [number, number];
  customStructure?: string;
  specificTone?: string;
  excludeTopics?: string[];
  mustInclude?: string[];
}

// 内容蓝图 (Content Blueprint)
export interface ContentBlueprint {
  // 用户必填（自然语言提取）
  seriesName: string;
  seriesDescription: string;
  episodeCount: number;
  targetAge: string;
  targetCountry?: string;

  // AI 自动推断
  knowledgeDomain: KnowledgeDomain;
  outputFormat: OutputFormat;
  inferredSettings: InferredSettings;

  // 用户可选覆盖
  userOverrides?: UserOverrides;

  // 特殊规则
  sequenceRule?: SequenceRule;
  chainRule?: ChainRule;

  // 角色设定
  persona?: SeriesCharacter;

  // 原始用户输入（保留用于日志）
  rawUserInput: string;
}

// 蓝图审核结果
export interface BlueprintCriticResult {
  passed: boolean;
  score: number;
  issues: string[];
  suggestions: string[];
  critiqueForRevision?: string;
}

// 通用知识点 (Universal Knowledge Point)
export interface UniversalKnowledgePoint {
  id: string;
  episodeNumber: number;

  // 核心内容
  topic: string;
  keyFact: string;
  explanation: string;

  // 故事化元素
  hookQuestion?: string;
  realLifeExample?: string;
  funFact?: string;

  // 元信息
  difficulty: 'easy' | 'medium' | 'hard';
  sourceReference?: string;
  verificationStatus?: 'verified' | 'uncertain' | 'pending';
  verificationIssues?: string[];

  // 接龙专用
  chainInfo?: {
    previousEnding: string;
    currentItem: string;
    nextStarting: string;
  };

  // 诗词专用
  poetryReference?: {
    poem: string;
    poet: string;
    dynasty: string;
  };
}

// 内容质量报告
export interface UniversalQualityReport {
  factualAccuracy: number;
  childSuitability: number;
  readability: number;
  engagementScore: number;
  educationalValue: number;
  narrativeFlow: number;
  wordCountCompliance: boolean;
  structureCompliance: boolean;
  overallPass: boolean;
  issues: string[];
  suggestions: string[];
}


// --- Mode C 知识故事化类型 ---

// 知识故事类型（用于 Mode C 知识故事化模式）
export type KnowledgeStoryType =
  | 'idiom'        // 成语故事
  | 'festival'     // 节日故事
  | 'philosophers' // 诸子百家
  | 'strategies';  // 三十六计

// 知识项目（通用知识点结构）
export interface KnowledgeItem {
  id: string;
  name: string;                   // 知识点名称（如"春节"、"守株待兔"、"围魏救赵"）
  type: KnowledgeStoryType;       // 知识类型
  orderIndex?: number;            // 排序索引
  chainWord?: string;             // 接龙字（成语专用）
  historicalContext?: {
    source: string;               // 出处
    era: string;                  // 时代
    historicalFigure: string;     // 相关人物
    originalStory: string;        // 原始故事/典故
    coreMoral: string;            // 核心寓意
    literalMeaning?: string;      // 字面意思（成语专用）
    customs?: string[];           // 习俗（节日专用）
    philosophy?: string;          // 哲学思想（诸子百家专用）
    strategyType?: string;        // 计策类型（三十六计专用）
    confidence: number;           // 可信度
    note?: string;                // 备注
  };
}

// Classic Story Info (Mode C)
export interface ClassicStory {
  id: string;
  title: string;              // Display title (can be combined)
  titleOriginal: string;      // Title in target country language
  titleChinese: string;       // Chinese translation of title
  origin: string;             // Country/culture of origin
  synopsis: string;           // Original synopsis (legacy)
  synopsisChinese: string;    // Chinese synopsis
  selectionReason: string;    // Chinese reason for selecting this story
  moralLesson?: string;
  publicDomain: boolean;
  // 长篇小说排序支持
  plotSequence?: number;      // 情节顺序编号（长篇小说类必填）
  plotCoverage?: string;      // 覆盖原著的范围（如"第1-3回"）
  themeType?: 'A' | 'B' | 'C'; // 主题类型：A=长篇小说, B=故事集, C=文化主题
  orderIndex?: number;        // 兼容旧字段
  // 故事风格分类
  storyType?: StoryType;      // 故事风格类型，用于差异化写作
  // 故事结构分类
  isSeriesEpisode?: boolean;  // true=连续剧单集（需前情/铺垫），false=独立完整故事
  previousConnection?: string; // 承接上一集的内容（连续剧单集）
  nextTeaser?: string;        // 为下一集做的铺垫（连续剧单集）
  // 成语接龙专用字段
  chainWord?: string;         // 接龙字（成语末字）
  isIdiomChain?: boolean;     // 是否为成语接龙模式
  // 知识故事化专用字段
  isKnowledgeStory?: boolean; // 是否为知识故事化模式
  knowledgeType?: 'idiom' | 'festival' | 'philosophers' | 'strategies';
  // 历史典故/知识背景上下文
  historicalContext?: {
    source: string;           // 出处（如《韩非子·五蠹》）
    era: string;              // 时代
    historicalFigure: string; // 历史人物
    originalStory: string;    // 原始典故
    coreMoral: string;        // 核心寓意
    literalMeaning?: string;  // 字面意思（成语专用）
    customs?: string[];       // 习俗（节日专用）
    philosophy?: string;      // 哲学思想（诸子百家专用）
    strategyType?: string;    // 计策类型（三十六计专用）
    confidence?: number;      // 可信度 (0-1)
    note?: string;            // 备注（如"典故来源存疑"）
  };
}

// History Entry for deduplication
export interface HistoryEntry {
  id: string;
  storyId: string;
  title: string;
  summary: string;
  keywords: string[];
  country: string;
  mode: StoryMode;
  createdAt: string;
}

// Task Checkpoint for persistence recovery
export interface TaskCheckpoint {
  stage: TaskStage;
  completedAt: string;
  outputs: {
    cultureContext?: any;       // CultureContext from agentCultureConsultant
    outline?: any;              // StoryOutline from agentEntropyPlanner  
    storyText?: string;         // Generated story text
    qaResult?: any;             // QA result
    ipBible?: any;              // For Mode B
    classicStories?: any[];     // For Mode C
  };
}

export interface Task {
  id: string;
  name: string;
  mode: StoryMode;
  targetCountry: string;
  progress: number;
  total: number;
  status: TaskStatus;
  stage: TaskStage; // Detailed stage
  createdAt: string;
  storyId?: string; // Link to the generated story
  ipBibleId?: string; // For Mode B tasks
  classicStoryId?: string; // For Mode C tasks
  retryCount?: number; // For circuit breaker
  errorMessage?: string;
  checkpoint?: TaskCheckpoint; // For persistence recovery
  batchId?: string; // Batch identifier for grouping tasks
  batchName?: string; // Human-readable batch name
  theme?: string; // Mode A/C: Story theme (e.g., "山海经", "成长与友情")
  ipBibleName?: string; // Mode B: IP name (e.g., "小兔白白")
  params?: CreationParams; // 保存原始参数用于工作流恢复
}

export interface Annotation {
  term: string;
  explanation: string;
  index: number;
}

export interface Story {
  id: string;
  taskId: string;
  title: string;
  targetLang: string; // Foreign language
  sourceLang: string; // Native language (translation)
  targetCountry: string;
  theme?: string; // Mode C theme preference
  outline?: string; // Added outline field
  annotations: Annotation[];
  qaReport?: QAStats;
  ipBibleId?: string; // For Mode B stories
  classicStoryId?: string; // For Mode C stories
  mode: StoryMode;
  createdAt?: string;
}

export interface StoryChapter {
  id: string;
  title: string;
  contentTarget: string;
  contentSource: string;
  annotations: Array<{ term: string; explanation: string; index: number }>;
}

export interface QAStats {
  safety: number;
  culture: number;
  lexile: number;
  audio: number;
  narrative: number;
  consistency: number;
  formatting: number;
  overallPass: boolean;
  suggestions?: string[];
}

export interface UserSettings {
  apiKey: string;
  modelPreference: GeminiModel;
  enableFallback: boolean;
  enableDedup: boolean;
  dedupScope: 'all' | 'recent';
}

// Outline structure
export interface Outline {
  title: string;
  synopsis: string;
  scenes?: string[];
  hook?: string;
  climax?: string;
  resolution?: string;
}

// Creation params
export interface CreationParams {
  mode: StoryMode;
  country: string;
  ageGroup: string;
  quantity: number;
  topic?: string;
  modelPreference?: GeminiModel;
  // Mode B specific
  ipSource?: IPSource | 'ai_generated' | 'user_defined' | 'existing_ip';
  ipUserInput?: string;
  existingIpBibleId?: string;
  userDefinedIP?: {
    name: string;
    protagonist: {
      name: string;
      species: string;
      coreFlaw: string;
      catchphrase: string;
      visualHook?: string;
    };
    worldSetting: string;
    supportingCharacters?: Array<{
      name: string;
      role: string;
      personality: string;
    }>;
    additionalNotes?: string;
  };
  // Mode C specific
  classicStoryId?: string;
  selectedClassicStory?: ClassicStory; // Full classic story object (legacy)
  classicStories?: ClassicStory[]; // All generated stories for Mode C
  theme?: string; // Mode C theme preference for Heritage Retriever
  // Mode C Idiom Chain / Knowledge Story specific
  modeCSubMode?: 'classic' | 'idiom_chain' | 'knowledge_story';
  knowledgeType?: 'idiom' | 'festival' | 'philosophers' | 'strategies';
  knowledgeItems?: Array<{ name: string; type: string }>;
  idiomChain?: IdiomChainItem[];
  // Mode A Universal specific
  modeASubMode?: 'creative' | 'universal';
  subMode?: 'universal';  // 简化标识
  trustMode?: boolean;    // 信任模式：跳过确认步骤
  universalInput?: string;  // 用户自然语言需求描述
  confirmedBlueprint?: ContentBlueprint;  // 确认后的蓝图
  confirmedKnowledgePoints?: UniversalKnowledgePoint[];  // 确认后的知识点
  // Dedup settings
  enableDedup?: boolean;
  dedupScope?: 'all' | 'recent';
}

// 成语接龙项
export interface IdiomChainItem {
  idiom: string;       // 成语
  chainWord: string;   // 接龙字（该成语的末字）
  orderIndex: number;  // 顺序索引
  story?: string;      // 对应的故事内容（可选）
}

// ============================================================
// Workflow State (for cross-navigation persistence)
// ============================================================
export interface WorkflowState {
  mode: StoryMode | null;          // 当前运行的模式
  isRunning: boolean;              // 是否正在运行
  currentStep: string | null;      // 当前步骤 ID
  progress: number;                // 进度 0-100
  data: {                          // 工作流数据
    classicStories?: ClassicStory[];
    retoldStories?: any[];
    outlines?: Outline[];
    selectedIP?: any;
  };
  // Mode A Universal v6 fields
  currentPlan?: any;               // 当前创意方案
  cultureContext?: string;         // 文化背景上下文
  pendingAction?: 'confirm_plan' | 'confirm_knowledge' | null;  // 等待的用户操作
}

// ============================================================
// Task Queue Types
// ============================================================

export enum QueueTaskStatus {
  PENDING = 'PENDING',       // 排队中
  RUNNING = 'RUNNING',       // 执行中
  COMPLETED = 'COMPLETED',   // 已完成
  FAILED = 'FAILED',         // 失败
  CANCELLED = 'CANCELLED',   // 已取消
}

export interface QueueTaskConfig {
  country: string;
  ageGroup: string;
  theme: string;
  quantity: number;
  enableDedup?: boolean;
  dedupScope?: 'all' | 'recent';
  seriesPlan?: any;  // Mode C series plan
  // Mode A/B specific configs can be added here
}

export interface QueueTask {
  id: string;
  mode: StoryMode;
  status: QueueTaskStatus;
  config: QueueTaskConfig;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  progress: number;
  currentStep?: string;
  error?: string;
  // Results reference
  resultCount?: number;  // Number of stories created
}

// ============================================================
// Task History (for QA score persistence)
// ============================================================
export interface TaskHistoryItem {
  id: string;
  mode: StoryMode;
  theme: string;
  country: string;
  createdAt: number;  // timestamp
  completedAt: number;  // timestamp
  storyCount: number;
  stories: TaskHistoryStory[];  // Individual story results
}

export interface TaskHistoryStory {
  title: string;
  content?: string;
  wordCount: number;
  qaScore: number;  // 0-100
  qaPassed: boolean;
  qaDetails?: {
    fidelity: number;
    childSuitability: number;
    narrativeFlow: number;
    culturalFit: number;
    formatting: number;
  };
}

// ============================================================
// Mode B 2.0 Types (Re-export from dedicated module)
// ============================================================
export * from './types/modeBTypes';

// ============================================================
// SCIENCE CONTENT WORKFLOW TYPES (Sci-Explorer)
// ============================================================

// 科普系列
export type ScienceSeries =
  | '万物好奇实验室'
  | '前沿黑科技周刊'
  | '我的身体说明书'
  | '极致生存档案'
  | '小小建筑师';

// 内容格式
export type ScienceFormat = 'QA' | 'TechPopular' | 'BodyGuide' | 'Exploration' | 'SurvivalGuide';

// 人设
export type SciencePersona = 'Dr. Curiosity' | 'Tech Teacher' | 'Body Conductor' | 'Master Builder' | 'Wild Explorer';

// 系列配置映射
export const SCIENCE_SERIES_CONFIG: Record<ScienceSeries, {
  format: ScienceFormat;
  formatLabel: string; // 中文格式名称
  persona: SciencePersona;
  personaLabel: string; // 中文人设名称
  color: string;
  icon: string;
  subtitle: string;
}> = {
  '万物好奇实验室': {
    format: 'QA',
    formatLabel: '问答体',
    persona: 'Dr. Curiosity',
    personaLabel: '好奇心博士',
    color: '#10B981', // 绿色
    icon: '🔍',
    subtitle: '身边万物的十万个为什么',
  },
  '前沿黑科技周刊': {
    format: 'TechPopular',
    formatLabel: '科普体',
    persona: 'Tech Teacher',
    personaLabel: '科技老师',
    color: '#3B82F6', // 蓝色
    icon: '🚀',
    subtitle: '给孩子的潮流科技简报',
  },
  '我的身体说明书': {
    format: 'BodyGuide',
    formatLabel: '指南体',
    persona: 'Body Conductor',
    personaLabel: '身体总指挥',
    color: '#EC4899', // 粉色
    icon: '❤️',
    subtitle: '听见身体的声音',
  },
  '极致生存档案': {
    format: 'SurvivalGuide',
    formatLabel: '档案体',
    persona: 'Wild Explorer',
    personaLabel: '荒野探险家',
    color: '#F97316', // 橙色
    icon: '🏕️',
    subtitle: '荒野求生必备知识',
  },
  '小小建筑师': {
    format: 'Exploration',
    formatLabel: '探索体',
    persona: 'Master Builder',
    personaLabel: '结构大师',
    color: '#8B5CF6', // 紫色
    icon: '📐',
    subtitle: '探索世界建筑的秘密',
  },
};

// 选题
export interface ScienceTopic {
  id: number;
  title: string;
  coreKnowledge: string;
  difficulty: 'easy' | 'medium' | 'hard';
  qaStatus?: 'pending' | 'pass' | 'fail';
  qaIssue?: {
    topicId: number;
    issue: string;
    suggestion: string;
  };
}

// QA 审核结果
export interface ScienceQAResult {
  overallPass: boolean;
  scores: {
    personaFit: number;
    scientificAccuracy: number;
    ageAppropriateness: number;
    formatCompliance: number;
  };
  critique_for_ai?: string;
}

// 生成的内容 (根据格式不同有不同字段)
export interface ScienceContentBase {
  format: ScienceFormat;
  funFact: string;
}

export interface ScienceContentQA extends ScienceContentBase {
  format: 'QA';
  question: string;
  shortAnswer: string;
  explanation: string;
  relatedQuestions: string[];
}

export interface ScienceContentTechPopular extends ScienceContentBase {
  format: 'TechPopular';
  title: string;
  intro: string;
  whatIsIt: string;
  whyAwesome: string;
}

export interface ScienceContentBodyGuide extends ScienceContentBase {
  format: 'BodyGuide';
  intro: string;
  teamwork: string;
  loveAction: string;
}

export interface ScienceContentExploration extends ScienceContentBase {
  format: 'Exploration';
  buildingName: string;
  location: string;
  hook: string;
  geometry: string;
  stability: string;
  beauty: string;
  tryThis: string;
}

export interface ScienceContentSurvivalGuide extends ScienceContentBase {
  format: 'SurvivalGuide';
  creatureName: string;
  habitat: string;
  scenario: string;
  survivalSkill: string;
  scienceBehind: string;
  adaptationWisdom: string;
  safetyTip: string;
}

export type ScienceContent =
  | ScienceContentQA
  | ScienceContentTechPopular
  | ScienceContentBodyGuide
  | ScienceContentExploration
  | ScienceContentSurvivalGuide;

// 科普工作流配置参数
export interface ScienceWorkflowParams {
  series: ScienceSeries;
  theme: string;
  ageGroup: '3-5' | '6-8' | '9-12';
  country: string;
  batchSize: number;
  totalQuantity?: number;
  existingTopics?: string[];
}
