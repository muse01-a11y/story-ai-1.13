
import React, { useState, useEffect } from 'react';
import { ViewState, Task, Story, TaskStatus, TaskStage, StoryMode, IPBible, ClassicStory, CreationParams, Outline, IPSource, EnhancedIPBible, SeriesMemory, ConceptArtistOutput, WorkflowState, QueueTask, QueueTaskStatus, TaskHistoryItem, TaskHistoryStory, ScienceSeries } from './types';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import CreationWizard from './components/CreationWizard';
import TaskQueue from './components/TaskQueue';
import StoryWorkbench from './components/StoryWorkbench';
import PromptLab from './components/PromptLab';
import HistoryArchive from './components/HistoryArchive';
import AssetLibrary from './components/AssetLibrary';
import AudioWorkbench from './components/AudioWorkbench';
import ModeADetailPage from './components/ModeADetailPage';
import ModeBDetailPage from './components/ModeBDetailPage';
import ModeCDetailPage from './components/ModeCDetailPage';
import ModeDDetailPage from './components/ModeDDetailPage';
import ScienceSeriesSelector from './components/ScienceSeriesSelector';
import ScienceDetailPage from './components/ScienceDetailPage';
import SettingsAPIPage from './components/SettingsAPIPage';
import SettingsAudioPage from './components/SettingsAudioPage';
import SettingsPromptPage from './components/SettingsPromptPage';
import SeriesManager from './components/SeriesManager';
import IPReviewModal from './components/IPReviewModal';
import { IPBibleViewer } from './components/IPBibleViewer';
import { ConceptSelector } from './components/ConceptSelector';
import { geminiService } from './services/geminiService';
import { storyDB } from './services/storyPersistence';
import { createModeBWorkflow } from './services/modeBWorkflowOrchestrator';
import { SAMPLE_CLASSIC_STORIES } from './constants';
import { hasBuiltInProfile, getBuiltInProfile } from './data/cultureProfiles';
import { getWorkflowCallback } from './hooks/useWorkflowState';
import { AudioProvider } from './contexts/AudioContext';
import GlobalAudioPlayer from './components/GlobalAudioPlayer';
import { validateStoryCompliance, getRetryPromptSuffix } from './utils/storyValidator';
import { runScienceContentWorkflow } from './services/scienceWorkflowService';
import { batchLocalize, processSingleStory } from './services/localizationWorkflowService';
import checkpointService from './services/checkpointService';
import { SupportedLanguage, ImportedStory as LocalizationImportedStory, BatchProgress } from './types/localization';
import TaskHistorySidebar from './components/TaskHistorySidebar';
import { ImportedStory } from './utils/importExcel';

const API_KEY_STORAGE_KEY = 'storyforge_api_key';

function App() {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.DASHBOARD);

  // Science mode state
  const [selectedScienceSeries, setSelectedScienceSeries] = useState<ScienceSeries | null>(null);

  // Real tasks - start with empty array
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isTasksLoaded, setIsTasksLoaded] = useState(false);  // Prevent saving before load

  // Recycle bin for deleted tasks
  const [deletedTasks, setDeletedTasks] = useState<Task[]>([]);

  // Real stories - start with empty array, load from localStorage
  const [stories, setStories] = useState<Story[]>([]);

  // IP Bibles storage
  const [ipBibles, setIpBibles] = useState<IPBible[]>([]);
  // Pending IP for confirmation
  const [pendingIPBible, setPendingIPBible] = useState<IPBible | null>(null);
  const [pendingTask, setPendingTask] = useState<Task | null>(null);
  // IP Review Modal state
  const [showIPReviewModal, setShowIPReviewModal] = useState(false);
  const [pendingParams, setPendingParams] = useState<CreationParams | null>(null);

  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Workflow state for cross-navigation persistence
  const [workflowState, setWorkflowState] = useState<WorkflowState>({
    mode: null,
    isRunning: false,
    currentStep: null,
    progress: 0,
    data: {}
  });

  // Helper function to update workflow state partially
  const updateWorkflowState = (update: Partial<WorkflowState>) => {
    setWorkflowState(prev => ({ ...prev, ...update }));
  };

  // ============================================================
  // Mode D Background Task State
  // ============================================================
  interface ModeDTaskState {
    isRunning: boolean;
    checkpointId: string | null;
    progress: BatchProgress;
    taskId: string | null;
    taskName: string | null;  // P2: 任务名称，用于区分多任务
    startedAt: string | null;
  }

  const [modeDTaskState, setModeDTaskState] = useState<ModeDTaskState>({
    isRunning: false,
    checkpointId: null,
    progress: { total: 0, completed: 0, passed: 0, failed: 0, needsReview: 0, inProgress: 0 },
    taskId: null,
    taskName: null,
    startedAt: null
  });

  const updateModeDProgress = (progress: BatchProgress) => {
    setModeDTaskState(prev => ({ ...prev, progress }));
  };

  // ============================================================
  // Task Queue System
  // ============================================================
  const QUEUE_STORAGE_KEY = 'storyforge_task_queue';

  const [taskQueue, setTaskQueue] = useState<QueueTask[]>(() => {
    try {
      const stored = localStorage.getItem(QUEUE_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Persist queue to localStorage
  useEffect(() => {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(taskQueue));
  }, [taskQueue]);

  // ============================================================
  // Task History System (for QA score persistence)
  // ============================================================
  const HISTORY_STORAGE_KEY = 'storyforge_task_history';

  const [taskHistory, setTaskHistory] = useState<TaskHistoryItem[]>(() => {
    try {
      const stored = localStorage.getItem(HISTORY_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Persist history to localStorage
  useEffect(() => {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(taskHistory));
  }, [taskHistory]);

  // Add completed task to history
  const addToTaskHistory = (item: TaskHistoryItem) => {
    setTaskHistory(prev => {
      // Keep only last 50 tasks to avoid localStorage overflow
      const updated = [item, ...prev].slice(0, 50);
      return updated;
    });
  };

  // Clear all history
  const clearTaskHistory = () => {
    setTaskHistory([]);
  };

  // Sidebar visibility state
  const [isHistorySidebarVisible, setIsHistorySidebarVisible] = useState(() => {
    try {
      const stored = localStorage.getItem('storyforge_sidebar_visible');
      return stored !== 'false'; // Default to visible
    } catch {
      return true;
    }
  });

  // Persist sidebar visibility
  useEffect(() => {
    localStorage.setItem('storyforge_sidebar_visible', String(isHistorySidebarVisible));
  }, [isHistorySidebarVisible]);

  // Listen for navigate-to-science event from CreationWizard
  useEffect(() => {
    const handleNavigateToScience = () => {
      setCurrentView(ViewState.MODE_SCIENCE_SELECT);
    };
    window.addEventListener('navigate-to-science', handleNavigateToScience);
    return () => {
      window.removeEventListener('navigate-to-science', handleNavigateToScience);
    };
  }, []);

  // Add task to queue
  const addToQueue = (task: Omit<QueueTask, 'id' | 'createdAt' | 'status' | 'progress'>) => {
    const newTask: QueueTask = {
      ...task,
      id: `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      status: QueueTaskStatus.PENDING,
      createdAt: new Date().toISOString(),
      progress: 0
    };
    setTaskQueue(prev => [...prev, newTask]);
    return newTask.id;
  };

  // Remove task from queue
  const removeFromQueue = (taskId: string) => {
    setTaskQueue(prev => prev.filter(t => t.id !== taskId));
  };

  // Reorder queue (move task up or down)
  const reorderQueue = (taskId: string, direction: 'up' | 'down') => {
    setTaskQueue(prev => {
      const idx = prev.findIndex(t => t.id === taskId);
      if (idx === -1) return prev;
      if (direction === 'up' && idx > 0) {
        const newQueue = [...prev];
        [newQueue[idx - 1], newQueue[idx]] = [newQueue[idx], newQueue[idx - 1]];
        return newQueue;
      }
      if (direction === 'down' && idx < prev.length - 1) {
        const newQueue = [...prev];
        [newQueue[idx], newQueue[idx + 1]] = [newQueue[idx + 1], newQueue[idx]];
        return newQueue;
      }
      return prev;
    });
  };

  // Update a specific queue task
  const updateQueueTask = (taskId: string, update: Partial<QueueTask>) => {
    setTaskQueue(prev => prev.map(t => t.id === taskId ? { ...t, ...update } : t));
  };

  // Clear completed/failed tasks from queue
  const clearCompletedQueue = () => {
    setTaskQueue(prev => prev.filter(t =>
      t.status === QueueTaskStatus.PENDING || t.status === QueueTaskStatus.RUNNING
    ));
  };

  // ============================================================
  // Localization Quick Action (出海快捷操作)
  // ============================================================
  const [preselectedLocalizeStoryId, setPreselectedLocalizeStoryId] = useState<string | null>(null);

  // 处理出海按钮点击 - 跳转到 Mode D 并预选故事
  const handleLocalizeStory = (storyId: string) => {
    setPreselectedLocalizeStoryId(storyId);
    setCurrentView(ViewState.MODE_D);
  };

  // Check for API Key on mount
  const [hasApiKey, setHasApiKey] = useState(false);

  // Mode B 2.0 Concept Selection state
  const [showConceptSelector, setShowConceptSelector] = useState(false);
  const [pendingConcepts, setPendingConcepts] = useState<ConceptArtistOutput | null>(null);
  const [conceptResolve, setConceptResolve] = useState<((index: number) => void) | null>(null);

  const STORY_HISTORY_KEY = 'storyforge_story_history';
  const IMPORTED_STORIES_KEY = 'storyforge_imported_stories';
  const DEDUP_IMPORT_KEY = 'storyforge_dedup_imported';

  // Imported stories from HistoryArchive (for deduplication)
  const [importedStories, setImportedStories] = useState<Story[]>([]);

  // Imported stories from Excel for deduplication (new feature)
  const [dedupImportedStories, setDedupImportedStories] = useState<ImportedStory[]>([]);

  // Load dedup imported stories from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(DEDUP_IMPORT_KEY);
    if (stored) {
      try {
        setDedupImportedStories(JSON.parse(stored));
      } catch (e) {
        console.error('[App] Failed to parse dedup imported stories', e);
      }
    }
  }, []);

  // Save dedup imported stories to localStorage
  const handleImportDedupStories = (newStories: ImportedStory[]) => {
    const updated = [...dedupImportedStories, ...newStories];
    setDedupImportedStories(updated);
    localStorage.setItem(DEDUP_IMPORT_KEY, JSON.stringify(updated));
    console.log(`[App] Imported ${newStories.length} stories for dedup, total: ${updated.length}`);
  };

  // Storage keys for persistence
  const TASKS_STORAGE_KEY = 'storyforge_tasks';
  const IP_BIBLES_STORAGE_KEY = 'storyforge_ip_bibles';

  // Load data from IndexedDB on mount
  useEffect(() => {
    const initializeApp = async () => {
      // Check API key
      const storedKey = localStorage.getItem(API_KEY_STORAGE_KEY);
      if (storedKey) {
        setHasApiKey(true);
        geminiService.init(storedKey);
      }

      // Migrate from localStorage if not done yet
      if (!storyDB.isMigrated()) {
        console.log('[App] Running migration from localStorage to IndexedDB...');
        const migrationResult = await storyDB.migrateFromLocalStorage();
        console.log('[App] Migration result:', migrationResult);
      }

      // Load stories from IndexedDB
      try {
        const loadedStories = await storyDB.getAllStories();
        if (loadedStories.length > 0) {
          setStories(loadedStories);
          console.log(`[App] Loaded ${loadedStories.length} stories from IndexedDB`);
        }
      } catch (e) {
        console.error('[App] Failed to load stories from IndexedDB:', e);
        // Fallback to localStorage
        const storedHistory = localStorage.getItem(STORY_HISTORY_KEY);
        if (storedHistory) {
          try {
            const parsedHistory = JSON.parse(storedHistory);
            setStories(parsedHistory);
            console.log(`[App] Fallback: Loaded ${parsedHistory.length} stories from localStorage`);
          } catch (e) {
            console.error('[App] Failed to parse story history', e);
          }
        }
      }

      // Load tasks from IndexedDB
      try {
        const loadedTasks = await storyDB.getAllTasks();
        if (loadedTasks.length > 0) {
          // Handle interrupted PROCESSING tasks
          const updatedTasks = loadedTasks.map((t: Task) => {
            if (t.status === TaskStatus.PROCESSING) {
              if (t.checkpoint && t.checkpoint.stage) {
                return { ...t, status: TaskStatus.PAUSED, errorMessage: `任务中断于: ${t.checkpoint.stage}，请删除后重新创建` };
              }
              return { ...t, status: TaskStatus.FAILED, stage: TaskStage.INIT, errorMessage: '任务中断，无检查点，请删除后重新创建' };
            }
            return t;
          });
          setTasks(updatedTasks);
          console.log(`[App] Loaded ${loadedTasks.length} tasks from IndexedDB`);
        }
        setIsTasksLoaded(true);  // Enable saving going forward
      } catch (e) {
        console.error('[App] Failed to load tasks from IndexedDB:', e);
        setIsTasksLoaded(true);  // Still enable saving even on error
      }

      // Load IP Bibles from IndexedDB
      try {
        const loadedIPBibles = await storyDB.getAllIPBibles();
        if (loadedIPBibles.length > 0) {
          setIpBibles(loadedIPBibles);
          console.log(`[App] Loaded ${loadedIPBibles.length} IP Bibles from IndexedDB`);
        }
      } catch (e) {
        console.error('[App] Failed to load IP Bibles from IndexedDB:', e);
      }

      // Load imported story history (still from localStorage as it's managed by HistoryArchive)
      const storedImported = localStorage.getItem(IMPORTED_STORIES_KEY);
      if (storedImported) {
        try {
          const parsedImported = JSON.parse(storedImported);
          const importedAsStories = parsedImported.map((entry: any) => ({
            id: entry.id,
            title: entry.title,
            targetLang: entry.summary || '',
            sourceLang: '',
            targetCountry: entry.country || '',
            mode: entry.mode,
            createdAt: entry.createdAt
          }));
          setImportedStories(importedAsStories);
          console.log(`[App] Loaded ${parsedImported.length} imported stories from history`);
        } catch (e) {
          console.error('[App] Failed to parse imported stories', e);
        }
      }
    };

    initializeApp();
  }, []);

  // Save stories to IndexedDB whenever stories change
  useEffect(() => {
    if (stories.length > 0) {
      storyDB.saveAllStories(stories).then(() => {
        console.log(`[App] Saved ${stories.length} stories to IndexedDB`);
      }).catch(e => {
        console.error('[App] Failed to save stories to IndexedDB:', e);
        // Fallback to localStorage
        localStorage.setItem(STORY_HISTORY_KEY, JSON.stringify(stories));
      });
    }
  }, [stories]);

  // Save tasks to IndexedDB whenever tasks change (but only after initial load)
  useEffect(() => {
    if (!isTasksLoaded) return;  // Don't save until we've loaded from IndexedDB
    storyDB.saveAllTasks(tasks).then(() => {
      console.log(`[App] Saved ${tasks.length} tasks to IndexedDB`);
    }).catch(e => {
      console.error('[App] Failed to save tasks to IndexedDB:', e);
    });
  }, [tasks, isTasksLoaded]);

  // Save IP Bibles to IndexedDB whenever ipBibles change
  useEffect(() => {
    if (ipBibles.length > 0) {
      storyDB.saveAllIPBibles(ipBibles).then(() => {
        console.log(`[App] Saved ${ipBibles.length} IP Bibles to IndexedDB`);
      }).catch(e => {
        console.error('[App] Failed to save IP Bibles to IndexedDB:', e);
      });
    }
  }, [ipBibles]);

  // Combined stories for deduplication (generated + imported)
  const allStoriesForDedup = [...stories, ...importedStories];

  // Helper to update task progress (also saves checkpoint for recovery)
  const updateTaskProgress = (taskId: string, stage: TaskStage, progress: number, total: number, status?: TaskStatus) => {
    setTasks(prev => prev.map(t =>
      t.id === taskId ? {
        ...t,
        stage,
        progress,
        status: status || t.status,
        // 保存检查点供页面刷新后恢复
        checkpoint: {
          stage,
          completedAt: new Date().toISOString(),
          outputs: t.checkpoint?.outputs || {}
        }
      } : t
    ));

    // 通知 UI 组件更新
    const callback = getWorkflowCallback();
    if (callback) {
      callback(stage, Math.round((progress / total) * 100));
    }
  };

  // Helper to save checkpoint for task recovery after refresh
  const saveCheckpoint = (taskId: string, stage: TaskStage, outputs: any) => {
    setTasks(prev => prev.map(t =>
      t.id === taskId
        ? {
          ...t,
          checkpoint: {
            stage,
            completedAt: new Date().toISOString(),
            outputs: { ...t.checkpoint?.outputs, ...outputs }
          }
        }
        : t
    ));
  };

  // Performance Timer Helper - 用于测量每个Agent的实际耗时
  const timedAgentCall = async <T,>(agentName: string, fn: () => Promise<T>): Promise<T> => {
    const startTime = Date.now();
    console.log(`[PERF] ${agentName} - Starting...`);
    try {
      const result = await fn();
      const duration = Date.now() - startTime;
      console.log(`[PERF] ${agentName} - Completed in ${(duration / 1000).toFixed(2)}s (${duration}ms)`);
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`[PERF] ${agentName} - FAILED after ${(duration / 1000).toFixed(2)}s: ${error}`);
      throw error;
    }
  };

  // 提取纯净故事文本 (处理 JSON 或纯文本输出)
  const extractStoryText = (rawOutput: string): { title: string; content: string } => {
    // 尝试解析 JSON 格式 {"title": "...", "story": "..."}
    try {
      const parsed = JSON.parse(rawOutput);
      if (parsed.title && parsed.story) {
        return { title: parsed.title, content: parsed.story };
      }
      if (parsed.story) {
        return { title: '', content: parsed.story };
      }
    } catch {
      // 非 JSON 格式，继续尝试其他格式
    }

    // 尝试解析 "标题：xxx\n\n正文" 格式
    const titleMatch = rawOutput.match(/^标题[：:]\s*(.+?)\n\n/);
    if (titleMatch) {
      return {
        title: titleMatch[1].trim(),
        content: rawOutput.replace(/^标题[：:].+?\n\n/, '').trim()
      };
    }

    // 直接返回原文
    return { title: '', content: rawOutput };
  };

  // --- ORCHESTRATOR: Mode A - Original Independent Story ---
  // 返回生成的大纲摘要用于批量查重
  const executeModeAWorkflow = async (task: Task, params: CreationParams, existingOutlines: string[] = []): Promise<string | null> => {
    const workflowStart = Date.now();
    console.log(`[PERF] ========== Mode A Workflow Started ==========`);
    console.log(`[PERF] Params: country=${params.country}, ageGroup=${params.ageGroup}, topic=${params.topic}`);
    try {
      // Step 1: Culture Analysis (use built-in profile for major markets)
      updateTaskProgress(task.id, TaskStage.CULTURE_ANALYSIS, 10, 100);
      let cultureContext: string;
      if (hasBuiltInProfile(params.country)) {
        cultureContext = getBuiltInProfile(params.country) || '';
        console.log(`[PERF] CultureConsultant - Using built-in profile (0ms)`);
      } else {
        cultureContext = await timedAgentCall('CultureConsultant', () =>
          geminiService.agentCultureConsultantCached(params.country)
        );
      }
      saveCheckpoint(task.id, TaskStage.CULTURE_ANALYSIS, { cultureContext });

      // Step 2: Outline Generation - 传入已有大纲确保不重复
      updateTaskProgress(task.id, TaskStage.OUTLINE_GEN, 25, 100);
      const outline = await timedAgentCall('EntropyPlanner', () =>
        geminiService.agentEntropyPlanner(
          { country: params.country, ageGroup: params.ageGroup, topic: params.topic },
          cultureContext,
          existingOutlines
        )
      );
      saveCheckpoint(task.id, TaskStage.OUTLINE_GEN, { outline });

      // Step 3: Outline Review
      updateTaskProgress(task.id, TaskStage.OUTLINE_REVIEW, 35, 100);
      const outlineReview = await timedAgentCall('OutlineCritic', () =>
        geminiService.agentOutlineCritic(outline, { country: params.country, ageGroup: params.ageGroup })
      );

      if (!outlineReview.approved) {
        console.log("Outline issues:", outlineReview.issues);
      }

      // Step 4: Story Writing
      updateTaskProgress(task.id, TaskStage.WRITING, 50, 100);
      let story = await timedAgentCall('HookDrivenWriter', () =>
        geminiService.agentHookDrivenWriter(outline, { country: params.country, ageGroup: params.ageGroup }, cultureContext)
      );
      saveCheckpoint(task.id, TaskStage.WRITING, { storyText: story });

      // Step 4.5: Story Completion Check & Continuation (for 9-12 age group long stories)
      const isOlderAgeGroup = params.ageGroup.includes('9-12') || params.ageGroup.includes('9岁') || params.ageGroup.includes('高年级');
      if (isOlderAgeGroup) {
        const MAX_CONTINUATION_ATTEMPTS = 3;
        for (let attempt = 0; attempt < MAX_CONTINUATION_ATTEMPTS; attempt++) {
          const completionCheck = await timedAgentCall(`CompletionChecker-${attempt + 1}`, () =>
            geminiService.agentStoryCompletionChecker(story, params.ageGroup)
          );
          console.log(`Story completion: ${completionCheck.isComplete ? 'Complete' : completionCheck.endType}, ${completionCheck.currentWordCount}/${completionCheck.expectedWordCount} chars`);

          if (completionCheck.isComplete) {
            break;
          }

          console.log(`Story incomplete (${completionCheck.endType}), continuing... attempt ${attempt + 1}`);
          updateTaskProgress(task.id, TaskStage.WRITING, 55 + attempt * 5, 100);

          const continuation = await timedAgentCall(`StoryContinue-${attempt + 1}`, () =>
            geminiService.agentStoryContinue(
              story,
              outline,
              { country: params.country, ageGroup: params.ageGroup },
              cultureContext,
              completionCheck.suggestedContinuation
            )
          );

          if (continuation) {
            story = story + '\n\n' + continuation;
            saveCheckpoint(task.id, TaskStage.WRITING, { storyText: story });
          } else {
            console.log('Continuation returned empty, stopping');
            break;
          }
        }
      }

      // Step 5: QA Check - 创意质量检查 (Mode A 专属)
      updateTaskProgress(task.id, TaskStage.QA_CHECK, 70, 100);
      const creativeQA = await timedAgentCall('CreativeQA', () =>
        geminiService.agentCreativeQA(story, { country: params.country, ageGroup: params.ageGroup }, outline, cultureContext)
      );
      // 转换为 QAStats 格式 (适配7维评审体系)
      const qaReport = {
        safety: creativeQA.childPerspective,
        culture: creativeQA.character,
        lexile: creativeQA.lexile,
        audio: creativeQA.wordCountCompliance,
        narrative: creativeQA.narrative,
        consistency: creativeQA.creativity,
        formatting: creativeQA.formatting,
        overallPass: creativeQA.overallPass,
        suggestions: creativeQA.suggestions
      };

      // Step 6: Translation & Annotation (中国市场跳过)
      let translationData = { chineseTitle: '', sourceLang: story, annotations: [] as Array<{ term: string; explanation: string; index: number }> };
      const isChina = params.country.includes('中国') || params.country.toLowerCase().includes('china');
      if (!isChina) {
        updateTaskProgress(task.id, TaskStage.ANNOTATION, 90, 100);
        translationData = await timedAgentCall('TranslatorAnnotator', () =>
          geminiService.agentTranslatorAnnotator(story, params.country)
        );
      } else {
        console.log(`[PERF] TranslatorAnnotator - Skipped for China (0ms)`);
      }

      // Done - Create Story (提取纯净文本)
      const { title: extractedTitle, content: cleanStory } = extractStoryText(story);
      const newStory: Story = {
        id: `S-${Date.now()}`,
        taskId: task.id,
        title: extractedTitle || outline.title || "Generated Story",
        targetLang: cleanStory,
        sourceLang: translationData.sourceLang,
        targetCountry: params.country,
        outline: outline.synopsis,
        annotations: translationData.annotations,
        qaReport,
        mode: StoryMode.A_INDEPENDENT,
        createdAt: new Date().toISOString()
      };

      // 只保存有效故事（有内容）
      if (newStory.targetLang && newStory.targetLang.trim().length > 0) {
        setStories(prev => [newStory, ...prev]);
      } else {
        console.warn('[App] Mode A story has empty content, skipping save');
      }
      updateTaskProgress(task.id, TaskStage.DONE, 100, 100, TaskStatus.COMPLETED);
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, storyId: newStory.id } : t));

      // Performance Summary
      const workflowDuration = Date.now() - workflowStart;
      console.log(`[PERF] ========== Mode A Workflow Completed ==========`);
      console.log(`[PERF] Total Duration: ${(workflowDuration / 1000).toFixed(2)}s (${workflowDuration}ms)`);
      console.log(`[PERF] Story Length: ${story.length} chars`);

      // 返回大纲摘要用于批量查重
      return `${outline.title}: ${outline.synopsis}`;

    } catch (error) {
      console.error("Mode A workflow failed:", error);
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: TaskStatus.FAILED, errorMessage: String(error) } : t));
      throw error;
    }
  };

  // --- ORCHESTRATOR: Mode A - 使用预生成大纲的工作流 (批处理模式) ---
  const executeModeAWorkflowWithOutline = async (
    task: Task,
    params: CreationParams,
    outline: Outline,
    cultureContext: string
  ): Promise<void> => {
    try {
      // Step 1: Outline Review (大纲已预生成)
      updateTaskProgress(task.id, TaskStage.OUTLINE_REVIEW, 20, 100);
      const outlineReview = await geminiService.agentOutlineCritic(outline, { country: params.country, ageGroup: params.ageGroup });

      if (!outlineReview.approved) {
        console.log("Outline issues:", outlineReview.issues);
      }

      // Step 2: Story Writing
      updateTaskProgress(task.id, TaskStage.WRITING, 40, 100);
      const story = await geminiService.agentHookDrivenWriter(outline, { country: params.country, ageGroup: params.ageGroup }, cultureContext);

      // Step 3: QA Check - 创意质量检查 (Mode A 专属)
      updateTaskProgress(task.id, TaskStage.QA_CHECK, 60, 100);
      const creativeQA = await geminiService.agentCreativeQA(story, { country: params.country, ageGroup: params.ageGroup }, outline, cultureContext);
      const qaReport = {
        safety: creativeQA.childPerspective,
        culture: creativeQA.character,
        lexile: creativeQA.lexile,
        audio: creativeQA.wordCountCompliance,
        narrative: creativeQA.narrative,
        consistency: creativeQA.creativity,
        formatting: creativeQA.formatting,
        overallPass: creativeQA.overallPass,
        suggestions: creativeQA.suggestions
      };

      // Step 4: Translation & Annotation (中国市场跳过)
      let translationData = { chineseTitle: '', sourceLang: story, annotations: [] as Array<{ term: string; explanation: string; index: number }> };
      const isChina = params.country.includes('中国') || params.country.toLowerCase().includes('china');
      if (!isChina) {
        updateTaskProgress(task.id, TaskStage.ANNOTATION, 90, 100);
        translationData = await geminiService.agentTranslatorAnnotator(story, params.country);
      }

      // Done - Create Story
      const newStory: Story = {
        id: `S-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        taskId: task.id,
        title: outline.title || "Generated Story",
        targetLang: story,
        sourceLang: translationData.sourceLang,
        targetCountry: params.country,
        outline: outline.synopsis,
        annotations: translationData.annotations,
        qaReport,
        mode: StoryMode.A_INDEPENDENT,
        createdAt: new Date().toISOString()
      };

      // 只保存有效故事（有内容）
      if (newStory.targetLang && newStory.targetLang.trim().length > 0) {
        setStories(prev => [newStory, ...prev]);
      } else {
        console.warn('[App] Mode A (outline) story has empty content, skipping save');
      }
      updateTaskProgress(task.id, TaskStage.DONE, 100, 100, TaskStatus.COMPLETED);
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, storyId: newStory.id } : t));

    } catch (error) {
      console.error("Mode A workflow (with outline) failed:", error);
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: TaskStatus.FAILED, errorMessage: String(error) } : t));
      throw error;
    }
  };

  // --- ORCHESTRATOR: Mode A Universal v6 - 通用儿童内容创作工作流 ---
  // 支持双检查点：创意方案确认 + 知识点确认
  const executeModeAUniversalWorkflow = async (
    task: Task,
    params: CreationParams,
    trustMode: boolean = false
  ): Promise<void> => {
    const workflowStart = Date.now();
    console.log(`[PERF] ========== Mode A Universal v6 Workflow Started ==========`);
    console.log(`[PERF] Params: country=${params.country}, ageGroup=${params.ageGroup}, quantity=${params.quantity}`);
    console.log(`[PERF] Trust Mode: ${trustMode ? 'ON' : 'OFF'}`);

    try {
      // Phase 1: Culture Analysis
      updateTaskProgress(task.id, TaskStage.CULTURE_ANALYSIS, 5, 100);
      let cultureContext: string;
      if (hasBuiltInProfile(params.country)) {
        cultureContext = getBuiltInProfile(params.country) || '';
        console.log(`[PERF] CultureConsultant - Using built-in profile (0ms)`);
      } else {
        cultureContext = await timedAgentCall('CultureConsultant', () =>
          geminiService.agentCultureConsultantCached(params.country)
        );
      }
      saveCheckpoint(task.id, TaskStage.CULTURE_ANALYSIS, { cultureContext });

      // Phase 2: Content Planning (创意策划 + 知识点规划)
      updateTaskProgress(task.id, TaskStage.BLUEPRINT_GEN, 15, 100);
      const plan = await timedAgentCall('ContentPlanner', () =>
        geminiService.agentContentPlanner(
          params.universalInput || '',
          params.country,
          params.ageGroup,
          params.quantity
        )
      );
      saveCheckpoint(task.id, TaskStage.BLUEPRINT_GEN, { plan });
      console.log(`[ContentPlanner] Generated plan for "${plan.seriesPositioning?.seriesName || 'Unknown'}"`);

      // Checkpoint 1: 创意方案确认（如果非信任模式）
      if (!trustMode) {
        updateTaskProgress(task.id, TaskStage.BLUEPRINT_CONFIRM, 20, 100, TaskStatus.PENDING_ACTION);
        // 保存工作流状态用于恢复
        updateWorkflowState({
          currentPlan: plan,
          cultureContext,
          pendingAction: 'confirm_plan'
        });
        console.log(`[Workflow] Paused for creative plan confirmation`);
        return; // 暂停工作流，等待用户确认
      }

      // Phase 3: 如果是信任模式或已确认，继续生成内容
      await executeModeAUniversalContentGeneration(task, params, plan, cultureContext);

    } catch (error) {
      console.error("Mode A Universal workflow failed:", error);
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: TaskStatus.FAILED, errorMessage: String(error) } : t));
      throw error;
    } finally {
      const totalTime = (Date.now() - workflowStart) / 1000;
      console.log(`[PERF] ========== Mode A Universal v6 Workflow Ended (${totalTime.toFixed(2)}s) ==========`);
    }
  };

  // --- ORCHESTRATOR: Mode A Universal - 内容生成阶段 ---
  // 从确认后的方案继续生成内容
  const executeModeAUniversalContentGeneration = async (
    task: Task,
    params: CreationParams,
    plan: any,
    cultureContext: string
  ): Promise<void> => {
    try {
      const knowledgePoints = plan.knowledgePoints || [];
      const totalPoints = knowledgePoints.length;

      console.log(`[ContentGeneration] Starting generation for ${totalPoints} knowledge points`);

      // 批量生成内容
      for (let i = 0; i < totalPoints; i++) {
        const point = knowledgePoints[i];
        const progressPercent = 30 + Math.floor((i / totalPoints) * 60);
        updateTaskProgress(task.id, TaskStage.CONTENT_GEN, progressPercent, 100);

        // 生成内容
        const content = await timedAgentCall(`ContentGenerator-${i + 1}`, () =>
          geminiService.agentUniversalContentGenerator(plan, point, cultureContext)
        );

        // 质量审核
        const qaResult = await timedAgentCall(`QualityAuditor-${i + 1}`, () =>
          geminiService.agentUniversalQualityAuditor(plan, content, point)
        );

        // 保存生成的内容
        const newStory: Story = {
          id: `S-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          taskId: task.id,
          title: content.title || `${plan.seriesPositioning?.seriesName} - 第${i + 1}集`,
          targetLang: content.content,
          sourceLang: content.content,
          targetCountry: params?.country || task.targetCountry,
          outline: point.topic,
          annotations: [],
          qaReport: {
            safety: qaResult.scores?.factualAccuracy || 0,
            culture: qaResult.scores?.styleConsistency || 0,
            lexile: 100,
            audio: 100,
            narrative: qaResult.scores?.creativeQuality || 0,
            consistency: qaResult.scores?.childSuitability || 0,
            formatting: 100,
            overallPass: qaResult.overallPass,
            suggestions: qaResult.suggestions || []
          },
          mode: StoryMode.A_INDEPENDENT,
          createdAt: new Date().toISOString()
        };

        if (newStory.targetLang && newStory.targetLang.trim().length > 0) {
          setStories(prev => [newStory, ...prev]);
        }

        console.log(`[ContentGeneration] ${i + 1}/${totalPoints} completed, QA: ${qaResult.overallPass ? 'PASS' : 'FAIL'}`);
      }

      // 完成
      updateTaskProgress(task.id, TaskStage.DONE, 100, 100, TaskStatus.COMPLETED);
      console.log(`[ContentGeneration] All ${totalPoints} content pieces generated successfully`);

    } catch (error) {
      console.error("Content generation failed:", error);
      throw error;
    }
  };

  // --- HANDLER: 恢复 Universal 工作流（确认创意方案后） ---
  const resumeUniversalAfterPlanConfirm = async (confirmedPlan: any): Promise<void> => {
    const processingTask = tasks.find(t => t.status === TaskStatus.PENDING_ACTION);
    if (!processingTask) {
      console.error('No pending task found to resume');
      return;
    }

    console.log(`[Workflow] Resuming after plan confirmation for task ${processingTask.id}`);

    // 更新任务状态
    setTasks(prev => prev.map(t =>
      t.id === processingTask.id ? { ...t, status: TaskStatus.PROCESSING } : t
    ));

    // 从工作流状态获取上下文
    const cultureContext = workflowState.cultureContext || '';

    // 继续执行内容生成
    await executeModeAUniversalContentGeneration(
      processingTask,
      processingTask.params,
      confirmedPlan,
      cultureContext
    );
  };

  // --- ORCHESTRATOR: Mode B 2.0 - IP Series Story (新版双环架构) ---
  const executeModeBWorkflow = async (task: Task, params: CreationParams, existingIPBibleId?: string) => {
    try {
      const apiKey = geminiService.getApiKey();
      if (!apiKey) {
        throw new Error('API Key not set');
      }

      // 创建 Mode B 2.0 工作流实例
      const workflow = createModeBWorkflow(
        apiKey,
        // 进度回调
        (taskId, stage, progress, total, status) => {
          updateTaskProgress(taskId, stage, progress, total, status);
        },
        // 故事输出回调
        (story) => {
          setStories(prev => [story, ...prev]);
          setTasks(prev => prev.map(t => t.id === task.id ? { ...t, storyId: story.id } : t));
        },
        // 用户选择概念回调 - 显示对话框让用户选择
        async (concepts) => {
          console.log('[Mode B 2.0] 显示概念选择对话框');
          return new Promise<number>((resolve) => {
            setPendingConcepts(concepts);
            setConceptResolve(() => resolve);
            setShowConceptSelector(true);
          });
        }
      );

      // 执行工作流
      await workflow.execute(task, params, existingIPBibleId);

    } catch (error) {
      console.error("Mode B 2.0 workflow failed:", error);
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: TaskStatus.FAILED, errorMessage: String(error) } : t));
      throw error;
    }
  };


  // --- ORCHESTRATOR: Mode C - Classic Retelling (Upgraded Workflow) ---
  const executeModeCWorkflow = async (
    task: Task,
    params: CreationParams,
    classic: ClassicStory,
    batchContext?: { previousOpenings: string[]; previousEndings: string[] }
  ): Promise<string> => {
    const MAX_QA_RETRIES = 3;

    try {
      // Step 1: 生成文化画像 (use built-in profile for major markets)
      updateTaskProgress(task.id, TaskStage.CULTURE_ANALYSIS, 10, 100);
      let cultureContext: string;
      if (hasBuiltInProfile(params.country)) {
        cultureContext = getBuiltInProfile(params.country) || '';
        console.log(`Using built-in culture profile for: ${params.country}`);
      } else {
        cultureContext = await geminiService.agentCultureConsultantCached(params.country);
      }

      // Step 2 & 3: 复现经典故事 + 质量审核 (with guided retry loop)
      let story = '';
      let qaResult: any = null;
      let qaPass = false;
      let lastCritique: string | undefined = undefined;

      for (let attempt = 0; attempt <= MAX_QA_RETRIES && !qaPass; attempt++) {
        // Step 2: 经典故事复现
        updateTaskProgress(task.id, TaskStage.CLASSIC_RETELLING, 30 + attempt * 10, 100);

        // 成语接龙模式：将前几个故事的开头和结尾传入以实现差异化
        if (classic.isIdiomChain && batchContext) {
          (classic as any).previousOpenings = batchContext.previousOpenings?.slice(-5); // 只保留最近5个
          (classic as any).previousEndings = batchContext.previousEndings?.slice(-5);   // 只保留最近5个
        }

        story = await geminiService.agentClassicStoryReteller(
          classic,
          cultureContext,
          params.country,
          params.ageGroup,
          lastCritique
        );

        // Step 3: 复现质量审核
        updateTaskProgress(task.id, TaskStage.CLASSIC_QA, 50 + attempt * 10, 100);
        qaResult = await geminiService.agentClassicStoryQA(story, classic, cultureContext, batchContext);

        if (qaResult.overallPass) {
          qaPass = true;
        } else if (attempt < MAX_QA_RETRIES) {
          // Store critique for next iteration's guided revision
          lastCritique = qaResult.critique_for_ai || qaResult.suggestions?.join('; ');
          console.log(`QA failed (attempt ${attempt + 1}), revising based on: ${lastCritique}`);
        }
      }

      const qaReport = {
        safety: qaResult.childSuitability * 20,
        culture: qaResult.culturalFit * 20,
        lexile: 80,
        audio: 80,
        narrative: qaResult.narrativeFlow * 20,
        consistency: qaResult.fidelity * 20,
        formatting: qaResult.formatting * 20,
        overallPass: qaResult.overallPass,
        suggestions: qaResult.suggestions
      };

      if (!qaPass) {
        console.warn(`QA still failed after ${MAX_QA_RETRIES} retries. Proceeding with best attempt.`);
      }

      // Step 4: 翻译与注释（如果目标国家是中国则跳过）
      let translationData = { sourceLang: story, annotations: [] };
      const isChina = params.country.includes('中国') || params.country.toLowerCase().includes('china');

      if (!isChina) {
        updateTaskProgress(task.id, TaskStage.ANNOTATION, 90, 100);
        translationData = await geminiService.agentTranslatorAnnotator(story, params.country);
      } else {
        console.log('Target is China, skipping Translator Annotator');
      }

      // 交付成品 (提取纯净文本)
      const { title: extractedTitle, content: cleanStory } = extractStoryText(story);
      const newStory: Story = {
        id: `S-${Date.now()}`,
        taskId: task.id,
        title: extractedTitle || classic.titleOriginal + (classic.titleChinese && classic.titleChinese !== classic.titleOriginal ? ` / ${classic.titleChinese}` : ''),
        targetLang: cleanStory,
        sourceLang: isChina ? '' : translationData.sourceLang,  // 中国市场不需要源语言翻译
        targetCountry: params.country,
        theme: params.theme || `${params.country}经典故事`,  // 主题偏好或默认
        outline: classic.synopsisChinese || classic.synopsis,
        annotations: translationData.annotations,
        qaReport,
        mode: StoryMode.C_CLASSIC,
        classicStoryId: classic.id,
        createdAt: new Date().toISOString()
      };

      // 只保存有效故事（有内容）
      if (newStory.targetLang && newStory.targetLang.trim().length > 0) {
        setStories(prev => [newStory, ...prev]);
        updateTaskProgress(task.id, TaskStage.DONE, 100, 100, TaskStatus.COMPLETED);
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, storyId: newStory.id } : t));
      } else {
        console.warn('[App] Mode C story has empty content, skipping save');
        updateTaskProgress(task.id, TaskStage.DONE, 100, 100, TaskStatus.FAILED);
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: TaskStatus.FAILED, errorMessage: '故事内容为空' } : t));
      }

      // 更新 workflowState.retoldStories 供 UI 实时显示
      if (newStory.targetLang && newStory.targetLang.trim().length > 0) {
        const currentRetold = workflowState.data.retoldStories || [];
        updateWorkflowState({
          data: {
            ...workflowState.data,
            retoldStories: [...currentRetold, {
              id: newStory.id,
              title: newStory.title,
              content: newStory.targetLang,
              wordCount: newStory.targetLang.length,
              qaReport  // 包含 QA 报告供 UI 显示
            }]
          }
        });
      }

      // Return story content for batch context collection
      return cleanStory;

    } catch (error) {
      console.error("Mode C workflow failed:", error);
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: TaskStatus.FAILED, errorMessage: String(error) } : t));
      throw error;
    }
    return ''; // Return empty string on error
  };

  // --- MAIN HANDLER: Create Task (支持批量创作) ---
  const handleCreateTask = async (params: CreationParams) => {
    console.log(`[handleCreateTask] Entry - params.quantity: ${params.quantity}`, params);
    const quantity = params.quantity || 1;
    setIsProcessing(true);

    // 生成批次 ID
    const batchId = `B-${Date.now()}`;

    // 计算今日批次序号（基于今天已创建的批次数量）
    const today = new Date().toLocaleDateString('zh-CN');
    const todayBatches = tasks.filter(t => {
      const taskDate = new Date(t.createdAt).toLocaleDateString('zh-CN');
      return taskDate === today && t.batchId;
    });
    const uniqueBatchIds = new Set(todayBatches.map(t => t.batchId));
    const batchNumber = uniqueBatchIds.size + 1;

    // 生成批次名称 (新格式: {模式标识} {核心主题} · #{序号})
    const getModeName = (mode: StoryMode, subMode?: string) => {
      if (mode === StoryMode.A_INDEPENDENT) {
        return subMode === 'universal' ? '通用' : '原创';
      }
      if (mode === StoryMode.B_IP_SERIES) return 'IP';
      if (mode === StoryMode.C_CLASSIC) return '经典';
      return '创作';
    };
    const modeName = getModeName(params.mode, params.subMode);
    const themeName = params.topic || params.userDefinedIP?.name || params.ipUserInput || params.theme || '';
    const batchName = themeName
      ? `${modeName} ${themeName} · #${batchNumber}`
      : `${modeName} · #${batchNumber}`;
    console.log(`[Batch] Created batch: ${batchId} - ${batchName}`);

    // Mode B 2.0: 直接启动新工作流，无需预生成 IP
    if (params.mode === StoryMode.B_IP_SERIES) {
      console.log('[Mode B 2.0] Starting new dual-loop workflow...');

      // 创建任务
      const ipName = params.userDefinedIP?.name || params.ipUserInput || 'IP系列';
      const newTask: Task = {
        id: `T-${Date.now()}`,
        name: `${ipName} (1/${quantity})`,
        mode: params.mode,
        targetCountry: params.country,
        progress: 0,
        total: 100,
        status: TaskStatus.PROCESSING,
        stage: TaskStage.INIT,
        createdAt: new Date().toISOString(),
        batchId,
        batchName,
        ipBibleName: params.userDefinedIP?.name || params.ipUserInput || 'IP Series'
      };

      setTasks(prev => [newTask, ...prev]);
      // 不自动跳转到队列，让用户在详情页看到工作流进度
      // setCurrentView(ViewState.QUEUE);

      try {
        // Mode B 2.0 工作流会自动处理:
        // 1. 创世纪环 (G1-G5): 创建 IP Bible
        // 2. 生长期环阶段 1 (S1-S2): 批量规划大纲
        // 3. 生长期环阶段 2 (S3-S5): 逐集创作故事
        console.log(`[Mode B 2.0] Starting workflow with quantity: ${params.quantity}`, params);
        await executeModeBWorkflow(newTask, params, params.existingIpBibleId);
      } catch (error) {
        console.error('[Mode B 2.0] Workflow failed:', error);
      }

      setIsProcessing(false);
      return;
    }

    // 为 Mode C 获取选中的经典故事列表
    const classicStories: ClassicStory[] = params.classicStories || [];
    // Legacy support: single story selection
    if (params.selectedClassicStory && classicStories.length === 0) {
      classicStories.push(params.selectedClassicStory);
    }

    // 批量创建任务 - Mode A 使用批处理大纲生成
    const BATCH_SIZE = 8; // 每批生成 8 个大纲
    const collectedOutlines: string[] = [];

    // Mode A Universal v6: 通用内容创作工作流
    if (params.mode === StoryMode.A_INDEPENDENT && params.subMode === 'universal') {
      console.log('[Mode A Universal] Starting v6 workflow...');

      const universalTopic = params.topic || '通用内容';
      const newTask: Task = {
        id: `T-${Date.now()}`,
        name: `${universalTopic} (1/${quantity})`,
        mode: params.mode,
        targetCountry: params.country,
        progress: 0,
        total: 100,
        status: TaskStatus.PROCESSING,
        stage: TaskStage.INIT,
        createdAt: new Date().toISOString(),
        batchId,
        batchName,
        params // 保存参数用于恢复工作流
      };

      setTasks(prev => [newTask, ...prev]);

      try {
        await executeModeAUniversalWorkflow(newTask, params, params.trustMode || false);
      } catch (error) {
        console.error('[Mode A Universal] Workflow failed:', error);
      }

      setIsProcessing(false);
      return;
    }

    if (params.mode === StoryMode.A_INDEPENDENT && quantity > 1) {
      // 批处理模式：【改进】先创建所有任务，再批量生成大纲

      // Step 1: 立即创建所有任务（状态为 PENDING）
      const taskIds: string[] = [];
      const createdTasks: Task[] = [];
      const originalTopic = params.topic || '原创故事';
      for (let i = 0; i < quantity; i++) {
        const taskIndex = i + 1;
        const newTask: Task = {
          id: `T-${Date.now()}-${i}`,
          name: `${originalTopic} (${taskIndex}/${quantity})`,
          mode: params.mode,
          targetCountry: params.country,
          progress: 0,
          total: 100,
          status: TaskStatus.PENDING_ACTION, // 等待大纲生成
          stage: TaskStage.INIT,
          createdAt: new Date().toISOString(),
          batchId,
          batchName,
          theme: params.topic
        };
        taskIds.push(newTask.id);
        createdTasks.push(newTask);
      }
      // 批量添加任务到队列（用户立即可见）
      setTasks(prev => [...createdTasks, ...prev]);
      // 不自动跳转到队列，让用户在详情页看到工作流进度
      // setCurrentView(ViewState.QUEUE);

      try {
        // Step 2: 获取文化画像
        let cultureContext: string;
        if (hasBuiltInProfile(params.country)) {
          cultureContext = getBuiltInProfile(params.country) || '';
          console.log(`Using built-in culture profile for batch: ${params.country}`);
        } else {
          cultureContext = await geminiService.agentCultureConsultantCached(params.country);
        }

        // Step 3: 分批生成大纲
        const allOutlines: Outline[] = [];
        const batchCount = Math.ceil(quantity / BATCH_SIZE);

        for (let batch = 0; batch < batchCount; batch++) {
          const remainingCount = quantity - allOutlines.length;
          const thisBatchSize = Math.min(BATCH_SIZE, remainingCount);

          console.log(`Generating batch ${batch + 1}/${batchCount}: ${thisBatchSize} outlines`);

          const batchOutlines = await geminiService.agentEntropyPlannerBatch(
            { country: params.country, ageGroup: params.ageGroup, topic: params.topic },
            cultureContext,
            thisBatchSize,
            collectedOutlines
          );

          batchOutlines.forEach(outline => {
            allOutlines.push(outline);
            collectedOutlines.push(`${outline.title}: ${outline.synopsis}`);
          });
        }

        // Step 4: 更新任务并执行后续工作流
        for (let i = 0; i < Math.min(allOutlines.length, taskIds.length); i++) {
          const outline = allOutlines[i];
          const taskId = taskIds[i];
          const taskIndex = i + 1;

          // 更新任务名称和状态（使用大纲标题）
          const taskTitle = outline.title || originalTopic;
          setTasks(prev => prev.map(t =>
            t.id === taskId
              ? { ...t, name: `${taskTitle} (${taskIndex}/${quantity})`, status: TaskStatus.PROCESSING, stage: TaskStage.OUTLINE_REVIEW }
              : t
          ));

          const updatedTask = { ...createdTasks[i], name: `${taskTitle} (${taskIndex}/${quantity})`, status: TaskStatus.PROCESSING };

          try {
            await executeModeAWorkflowWithOutline(updatedTask, params, outline, cultureContext);
          } catch (error) {
            console.error(`Task ${taskIndex}/${quantity} failed:`, error);
            setTasks(prev => prev.map(t =>
              t.id === taskId ? { ...t, status: TaskStatus.FAILED, errorMessage: String(error) } : t
            ));
          }
        }
      } catch (error) {
        console.error("Batch outline generation failed:", error);
        // 将所有任务标记为失败
        setTasks(prev => prev.map(t =>
          taskIds.includes(t.id) ? { ...t, status: TaskStatus.FAILED, errorMessage: '大纲生成失败: ' + String(error) } : t
        ));
        alert("批量大纲生成失败，请检查 API Key 设置。");
      }
    } else if (params.mode === StoryMode.C_CLASSIC) {
      // Mode C: 分批获取经典故事列表，每批最多10个，跨批查重

      // 检查是否是成语接龙模式
      const idiomChain = (params as any).idiomChain;

      if (params.modeCSubMode === 'idiom_chain' && idiomChain && idiomChain.length > 0) {
        // 成语接龙模式：先检索历史典故，再创建故事列表
        console.log(`[Mode C - Idiom Chain] Starting with ${idiomChain.length} idioms`);

        // Step 1: 调用 Idiom Historian 获取历史典故
        console.log(`[Mode C - Idiom Chain] Fetching historical context...`);
        const idiomNames = idiomChain.map((item: any) => item.idiom);
        const idiomHistories = await geminiService.agentIdiomHistorian(idiomNames);
        console.log(`[Mode C - Idiom Chain] Retrieved ${idiomHistories.length} idiom histories`);

        // 创建成语 -> 典故的映射
        const historyMap = new Map<string, any>();
        idiomHistories.forEach(h => historyMap.set(h.idiom, h));

        // Step 1.5: 检查典故可信度，记录低可信度的成语
        const lowConfidenceIdioms: string[] = [];
        idiomHistories.forEach(h => {
          if (h.confidence < 0.7) {
            lowConfidenceIdioms.push(`${h.idiom} (confidence: ${h.confidence}, note: ${h.note || 'N/A'})`);
          }
        });
        if (lowConfidenceIdioms.length > 0) {
          console.warn(`[Mode C - Idiom Chain] ⚠️ ${lowConfidenceIdioms.length} idioms have low confidence:`);
          lowConfidenceIdioms.forEach(s => console.warn(`  - ${s}`));
        }

        // Step 2: 将成语接龙转换为 classicStories 格式（包含历史典故）
        const idiomStories: ClassicStory[] = idiomChain.map((item: any, i: number) => {
          const history = historyMap.get(item.idiom);
          const confidence = history?.confidence || 0;

          // 如果典故可信度过低，在 synopsis 中标注
          const synopsis = history?.originalStory || `解释成语「${item.idiom}」的由来和寓意`;
          const synopsisWithNote = confidence < 0.7
            ? `[典故待核实] ${synopsis}`
            : synopsis;

          return {
            id: 'CS-IDIOM-' + Date.now() + '-' + i,
            title: item.idiom,
            titleOriginal: item.idiom,
            titleChinese: '',
            origin: history?.source || '成语故事',
            synopsis: synopsisWithNote,
            synopsisChinese: synopsisWithNote,
            plotSequence: item.orderIndex,
            plotCoverage: history?.era || '',
            previousConnection: i > 0 ? `上一个成语「${idiomChain[i - 1].idiom}」的末字是「${idiomChain[i - 1].chainWord}」` : null,
            nextTeaser: i < idiomChain.length - 1 ? `下一个成语以「${item.chainWord}」开头` : null,
            themeType: 'C' as const,
            publicDomain: true,
            moralLesson: history?.coreMoral || '',
            selectionReason: confidence < 0.7 ? `⚠️ 典故待核实` : `成语接龙第 ${item.orderIndex} 个`,
            orderIndex: item.orderIndex,
            // 成语接龙专用字段
            chainWord: item.chainWord,
            isIdiomChain: true,
            // 历史典故上下文（传递给 Reteller）
            historicalContext: history ? {
              source: history.source,
              era: history.era,
              historicalFigure: history.historicalFigure,
              originalStory: history.originalStory,
              coreMoral: history.coreMoral,
              literalMeaning: history.literalMeaning,
              confidence: history.confidence,
              note: history.note
            } : undefined
          };
        });

        classicStories.push(...idiomStories);
        const validCount = idiomStories.filter(s => (s.historicalContext as any)?.confidence >= 0.7).length;
        console.log(`[Mode C - Idiom Chain] Created ${idiomStories.length} stories (${validCount} high-confidence, ${idiomStories.length - validCount} low-confidence)`);


      } else if (params.modeCSubMode === 'knowledge_story' && (params as any).knowledgeItems) {
        // 知识故事化模式：通用知识类型（节日、诸子百家、三十六计等）
        const knowledgeItems = (params as any).knowledgeItems as Array<{ name: string; type: string; style?: string }>;
        const knowledgeType = (params as any).knowledgeType as 'idiom' | 'festival' | 'philosophers' | 'strategies';

        console.log(`[Mode C - Knowledge Story] Starting with ${knowledgeItems.length} ${knowledgeType} items`);

        // Step 1: 调用 Knowledge Retriever 获取知识背景
        console.log(`[Mode C - Knowledge Story] Fetching knowledge context...`);
        const itemNames = knowledgeItems.map(item => item.name);
        const knowledgeHistories = await geminiService.agentKnowledgeRetriever(itemNames, knowledgeType);
        console.log(`[Mode C - Knowledge Story] Retrieved ${knowledgeHistories.length} knowledge items`);

        // 创建知识项 -> 背景的映射
        const historyMap = new Map<string, any>();
        knowledgeHistories.forEach(h => historyMap.set(h.name, h));

        // 创建知识项 -> 风格的映射
        const styleMap = new Map<string, string>();
        knowledgeItems.forEach(item => {
          if (item.style) styleMap.set(item.name, item.style);
        });

        // Step 1.5: 检查可信度
        const lowConfidenceItems: string[] = [];
        knowledgeHistories.forEach(h => {
          if (h.confidence < 0.7) {
            lowConfidenceItems.push(`${h.name} (confidence: ${h.confidence}, note: ${h.note || 'N/A'})`);
          }
        });
        if (lowConfidenceItems.length > 0) {
          console.warn(`[Mode C - Knowledge Story] ⚠️ ${lowConfidenceItems.length} items have low confidence:`);
          lowConfidenceItems.forEach(s => console.warn(`  - ${s}`));
        }

        // Step 2: 将知识项转换为 classicStories 格式
        const knowledgeStories: ClassicStory[] = knowledgeItems.map((item, i) => {
          const history = historyMap.get(item.name);
          const confidence = history?.confidence || 0;
          const itemStyle = styleMap.get(item.name) || 'classical'; // 默认古典风格

          const synopsis = history?.originalStory || `讲述「${item.name}」的故事`;
          const synopsisWithNote = confidence < 0.7 ? `[资料待核实] ${synopsis}` : synopsis;

          return {
            id: 'CS-KS-' + Date.now() + '-' + i,
            title: item.name,
            titleOriginal: item.name,
            titleChinese: '',
            origin: history?.source || knowledgeType,
            synopsis: synopsisWithNote,
            synopsisChinese: synopsisWithNote,
            plotSequence: i + 1,
            plotCoverage: history?.era || '',
            previousConnection: null,
            nextTeaser: null,
            themeType: 'C' as const,
            publicDomain: true,
            moralLesson: history?.coreMoral || '',
            selectionReason: confidence < 0.7 ? `⚠️ 资料待核实` : `知识故事化 #${i + 1}`,
            orderIndex: i + 1,
            // 知识故事化专用字段
            isIdiomChain: false,
            isKnowledgeStory: true,
            knowledgeType: knowledgeType,
            style: itemStyle, // 传递用户选择的风格
            // 知识背景（传递给 Reteller）
            historicalContext: history ? {
              source: history.source,
              era: history.era,
              historicalFigure: history.historicalFigure,
              originalStory: history.originalStory,
              coreMoral: history.coreMoral,
              literalMeaning: history.literalMeaning,
              customs: history.customs,
              philosophy: history.philosophy,
              strategyType: history.strategyType,
              confidence: history.confidence,
              note: history.note
            } : undefined
          };
        });

        classicStories.push(...knowledgeStories);
        const validCount = knowledgeStories.filter(s => (s.historicalContext as any)?.confidence >= 0.7).length;
        console.log(`[Mode C - Knowledge Story] Created ${knowledgeStories.length} stories (${validCount} high-confidence)`);

      } else if ((params as any).seriesPlan && (params as any).seriesPlan.stories && (params as any).seriesPlan.stories.length > 0) {
        // 检查是否有确认的规划列表（来自系列规划模式）
        const seriesPlan = (params as any).seriesPlan;

        // 使用规划列表直接创建 classicStories，跳过 heritage_retriever
        console.log(`[Mode C] Using confirmed series plan with ${seriesPlan.stories.length} stories`);

        const plannedStories = seriesPlan.stories.map((s: any, i: number) => ({
          id: 'CS-' + Date.now() + '-' + i,
          title: s.title,
          titleOriginal: s.title,
          titleChinese: '',
          origin: s.origin || seriesPlan.workCoverage,
          synopsis: s.synopsisChinese,
          synopsisChinese: s.synopsisChinese,
          plotSequence: s.plotSequence,
          plotCoverage: s.plotCoverage,
          previousConnection: s.previousConnection,
          nextTeaser: s.nextTeaser,
          themeType: 'C' as const,
          publicDomain: true,
          moralLesson: '',
          selectionReason: '',
          orderIndex: s.plotSequence
        }));

        classicStories.push(...plannedStories);
        console.log(`[Mode C] Loaded ${plannedStories.length} stories from series plan`);

      } else if (classicStories.length === 0) {
        // 无规划列表，使用原有的 heritage_retriever 流程
        const BATCH_SIZE = 10;
        const totalQuantity = params.quantity || 5;
        const totalBatches = Math.ceil(totalQuantity / BATCH_SIZE);

        // 跨会话查重：从已有故事中获取同主题的故事标题和梗概
        // 读取 IndexedDB 中已保存的 Mode C 故事（排除回收站中的任务关联的故事）
        const deletedTaskIds = new Set(deletedTasks.map(t => t.id));
        const existingModeCStories = stories.filter(s =>
          s.mode === StoryMode.C_CLASSIC && !deletedTaskIds.has(s.taskId)
        );

        // 检测主题中是否包含具体故事名称（如"聊斋中的香玉"）
        // 如果是，从排除列表中移除该故事，允许重新生成
        const themeText = (params.theme || '').trim();

        // 合并所有查重数据源：
        // 1. 已生成的 Mode C 故事
        // 2. 从 Excel 导入的查重数据 (dedupImportedStories)
        const excludeStories: Array<{ title: string; synopsisChinese: string }> = [
          // 来源 1: 已生成的 Mode C 故事
          ...existingModeCStories
            .map(s => ({
              title: s.title.includes(' / ') ? s.title.split(' / ')[0].trim() : s.title,
              synopsisChinese: s.targetLang ? s.targetLang.substring(0, 200) : '' // 用正文前200字作为梗概
            }))
            .filter(s => {
              // 如果主题包含这个故事的标题，则不排除它（允许重新生成）
              if (themeText && themeText.includes(s.title)) {
                console.log(`[Mode C] Specific story "${s.title}" detected in theme, removing from exclude list`);
                return false;
              }
              return true;
            }),
          // 来源 2: 从 Excel 导入的查重数据【新增】
          ...dedupImportedStories.map(s => ({
            title: s.titleChinese || s.title, // 优先使用中文标题
            synopsisChinese: s.synopsis || ''
          }))
        ];

        console.log(`[Mode C] Cross-session dedup: Found ${existingModeCStories.length} existing Mode C stories, ${dedupImportedStories.length} imported dedup entries`);
        console.log(`[Mode C] Starting Heritage Retrieval: ${totalQuantity} stories in ${totalBatches} batch(es), excluding ${excludeStories.length} total`);

        for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
          const remaining = totalQuantity - classicStories.length;
          const batchQuantity = Math.min(BATCH_SIZE, remaining);

          const retrievalTask: Task = {
            id: `T-${Date.now()}-heritage-${batchIndex}`,
            name: totalBatches > 1
              ? `经典检索 ${batchIndex + 1}/${totalBatches} - ${params.country}`
              : `经典检索 - ${params.country}`,
            mode: params.mode,
            targetCountry: params.country,
            progress: 0,
            total: 100,
            status: TaskStatus.PROCESSING,
            stage: TaskStage.HERITAGE_RETRIEVAL,
            createdAt: new Date().toISOString(),
            batchId,
            batchName
          };
          setTasks(prev => [retrievalTask, ...prev]);

          try {
            console.log(`[Mode C] Batch ${batchIndex + 1}/${totalBatches}: Requesting ${batchQuantity} stories, excluding ${excludeStories.length} existing`);

            // 查找同主题上一批最后一个故事的标题和序号（用于有序续接）
            let lastStoryTitle: string | undefined;
            let lastPlotSequence: number | undefined;
            if (params.theme && classicStories.length > 0) {
              // 从已生成的故事列表取最后一个
              const lastStory = classicStories[classicStories.length - 1];
              lastStoryTitle = lastStory.title;
              lastPlotSequence = lastStory.plotSequence;
              console.log(`[Mode C] Sequential mode: continuing after【${lastStoryTitle}】 plotSequence=${lastPlotSequence}`);
            }

            const result = await geminiService.agentHeritageRetriever(
              params.country,
              params.theme || '',
              batchQuantity,
              excludeStories.length > 0 ? excludeStories : undefined,
              lastStoryTitle,  // 传入上一批最后故事标题
              lastPlotSequence // 传入上一批最后情节序号
            );
            const stories = result.stories;

            console.log(`[Mode C] Batch ${batchIndex + 1} complete: got ${stories.length} stories`);

            // 添加到经典故事列表
            classicStories.push(...stories);

            // 更新排除列表用于下一批查重
            stories.forEach(s => {
              excludeStories.push({
                title: s.title,
                synopsisChinese: s.synopsisChinese || s.synopsis || ''
              });
            });

            // 更新检索任务状态
            setTasks(prev => prev.map(t =>
              t.id === retrievalTask.id
                ? { ...t, status: TaskStatus.COMPLETED, progress: 100 }
                : t
            ));
          } catch (error) {
            console.error(`[Mode C] Batch ${batchIndex + 1} Heritage Retrieval failed:`, error);
            setTasks(prev => prev.map(t =>
              t.id === retrievalTask.id
                ? { ...t, status: TaskStatus.FAILED, errorMessage: String(error) }
                : t
            ));
            // 继续下一批，不中断整个流程
          }
        }

        console.log(`[Mode C] Heritage Retrieval complete: total ${classicStories.length} stories`);

        // 更新 workflowState 的 classicStories 供 UI 显示
        updateWorkflowState({
          data: { ...workflowState.data, classicStories: classicStories }
        });

        if (classicStories.length === 0) {
          console.error('[Mode C] No stories retrieved, aborting');
          setIsProcessing(false);
          return;
        }
      }

      // Mode C: 遍历每个经典故事创建任务
      // Maintain batch context for opening/ending diversity check
      const batchContext: { previousOpenings: string[]; previousEndings: string[] } = {
        previousOpenings: [],
        previousEndings: []
      };

      for (let i = 0; i < classicStories.length; i++) {
        const classic = classicStories[i];
        const taskIndex = i + 1;
        const classicTitle = classic.titleChinese || classic.title;
        const newTask: Task = {
          id: `T-${Date.now()}-${i}`,
          name: `${classicTitle} (${taskIndex}/${classicStories.length})`,
          mode: params.mode,
          targetCountry: params.country,
          progress: 0,
          total: 100,
          status: TaskStatus.PROCESSING,
          stage: TaskStage.CULTURE_ANALYSIS,
          createdAt: new Date().toISOString(),
          batchId,
          batchName,
          theme: params.theme
        };

        setTasks(prev => [newTask, ...prev]);

        try {
          const storyContent = await executeModeCWorkflow(newTask, params, classic, batchContext);
          // Add this story's opening/ending to batch context for next story
          if (storyContent && storyContent.length > 0) {
            batchContext.previousOpenings.push(storyContent.substring(0, 100));
            batchContext.previousEndings.push(storyContent.slice(-100));
          }
        } catch (error) {
          console.error(`Mode C Task ${taskIndex}/${classicStories.length} failed:`, error);
        }
      }

      // 保存到历史记录（包含 QA 评分）
      const retoldStories = workflowState.data.retoldStories || [];
      if (retoldStories.length > 0) {
        const historyItem: TaskHistoryItem = {
          id: `history_${Date.now()}`,
          mode: StoryMode.C_CLASSIC,
          theme: params.theme || '经典故事',
          country: params.country,
          createdAt: Date.now() - (retoldStories.length * 60000), // 估算开始时间
          completedAt: Date.now(),
          storyCount: retoldStories.length,
          stories: retoldStories.map((s: any) => ({
            title: s.title || '未命名故事',
            wordCount: s.content?.length || s.wordCount || 0,
            qaScore: s.qaReport ? Math.round((
              (s.qaReport.fidelity || s.qaReport.consistency || 0) +
              (s.qaReport.childSuitability || s.qaReport.safety || 0) +
              (s.qaReport.narrativeFlow || s.qaReport.narrative || 0) +
              (s.qaReport.culturalFit || s.qaReport.culture || 0) +
              (s.qaReport.formatting || 0)
            ) / 5) : 0,
            qaPassed: s.qaReport?.overallPass || false,
            qaDetails: s.qaReport ? {
              fidelity: s.qaReport.fidelity || s.qaReport.consistency || 0,
              childSuitability: s.qaReport.childSuitability || s.qaReport.safety || 0,
              narrativeFlow: s.qaReport.narrativeFlow || s.qaReport.narrative || 0,
              culturalFit: s.qaReport.culturalFit || s.qaReport.culture || 0,
              formatting: s.qaReport.formatting || 0
            } : undefined
          }))
        };
        addToTaskHistory(historyItem);
        console.log('[Mode C] Saved task to history with', historyItem.storyCount, 'stories');
      }
    } else {
      // 单个创建模式（仅 Mode A 单个）- Mode B 通过 IP 审核弹窗回调处理
      const singleTopic = params.topic || '原创故事';
      for (let i = 0; i < quantity; i++) {
        const taskIndex = i + 1;
        const newTask: Task = {
          id: `T-${Date.now()}-${i}`,
          name: `${singleTopic} (${taskIndex}/${quantity})`,
          mode: params.mode,
          targetCountry: params.country,
          progress: 0,
          total: 100,
          status: TaskStatus.PROCESSING,
          stage: TaskStage.INIT,
          createdAt: new Date().toISOString(),
          batchId,
          batchName,
          theme: params.topic
        };

        setTasks(prev => [newTask, ...prev]);

        try {
          if (params.mode === StoryMode.A_INDEPENDENT) {
            // 原创模式 (Mode A only supports creative mode now)
            const generatedOutline = await executeModeAWorkflow(newTask, params, collectedOutlines);
            if (generatedOutline) {
              collectedOutlines.push(generatedOutline);
            }
          }
          // Mode B 已在前面 return，不会到达这里
        } catch (error) {
          console.error(`Task ${taskIndex}/${quantity} failed:`, error);
        }
      }
    }

    // 不自动跳转到队列，让用户在详情页看到工作流进度
    // setCurrentView(ViewState.QUEUE);

    // 检查是否有任务处于 PENDING_ACTION 状态（如科普模式等待用户确认知识点）
    // 如果有，不重置工作流状态，保持 UI 显示
    // 注意：使用 setTasks 函数形式来获取最新的任务状态，避免闭包陷阱
    let latestHasPendingAction = false;
    setTasks(currentTasks => {
      latestHasPendingAction = currentTasks.some(t => t.status === TaskStatus.PENDING_ACTION);
      return currentTasks; // 不修改，只读取
    });

    if (!latestHasPendingAction) {
      // 重置工作流状态，但保留 classicStories 和 retoldStories 供表格显示
      updateWorkflowState({
        mode: null,
        isRunning: false,
        currentStep: null,
        progress: 100
        // 不重置 data，保留 classicStories 和 retoldStories
      });
    }

    setIsProcessing(false);
  };

  // --- IP 审核确认回调 (Mode B 2.0: 不再使用旧流程，直接启动新工作流) ---
  const handleIPConfirmed = async (confirmedIP: IPBible) => {
    setShowIPReviewModal(false);

    if (!pendingParams) return;

    // Legacy: 保存旧版 IP 到资产库 (兼容)
    setIpBibles(prev => [confirmedIP, ...prev]);

    const params = pendingParams;

    setIsProcessing(true);

    // Mode B 2.0: 创建单个任务，工作流内部会处理批量大纲
    const ipNameConfirmed = confirmedIP.name || 'IP系列';
    const newTask: Task = {
      id: `T-${Date.now()}`,
      name: `${ipNameConfirmed} (1/${params.quantity || 1})`,
      mode: params.mode,
      targetCountry: params.country,
      progress: 0,
      total: 100,
      status: TaskStatus.PROCESSING,
      stage: TaskStage.INIT,
      createdAt: new Date().toISOString(),
      ipBibleName: confirmedIP.name || 'IP Series'
    };

    setTasks(prev => [newTask, ...prev]);

    try {
      // Mode B 2.0 工作流会自动处理 IP 创建和批量故事生成
      // 传入 undefined 表示需要创建新 IP (或可以传入现有 IP ID)
      await executeModeBWorkflow(newTask, params);
    } catch (error) {
      console.error(`Mode B 2.0 Task failed:`, error);
    }

    setPendingIPBible(null);
    setPendingParams(null);
    // 不自动跳转到队列
    // setCurrentView(ViewState.QUEUE);
    setIsProcessing(false);
  };

  const handleIPCancel = () => {
    setShowIPReviewModal(false);
    setPendingIPBible(null);
    setPendingParams(null);
  };

  // --- Mode B 2.0: 概念选择回调 ---
  const handleConceptSelect = (index: number) => {
    console.log('[Mode B 2.0] 用户选择概念:', index);
    setShowConceptSelector(false);
    if (conceptResolve) {
      conceptResolve(index);
    }
    setPendingConcepts(null);
    setConceptResolve(null);
  };

  const handleConceptCancel = () => {
    setShowConceptSelector(false);
    setPendingConcepts(null);
    // 取消时使用推荐的概念
    if (conceptResolve && pendingConcepts) {
      conceptResolve(pendingConcepts.recommendation.preferredConcept);
    }
    setConceptResolve(null);
  };

  // Task delete handlers
  const handleDeleteTask = (taskId: string) => {
    const taskToDelete = tasks.find(t => t.id === taskId);
    if (taskToDelete) {
      setTasks(prev => prev.filter(t => t.id !== taskId));
      setDeletedTasks(prev => [...prev, taskToDelete]);
    }
  };

  const handleRestoreTask = (taskId: string) => {
    const taskToRestore = deletedTasks.find(t => t.id === taskId);
    if (taskToRestore) {
      setDeletedTasks(prev => prev.filter(t => t.id !== taskId));
      setTasks(prev => [...prev, taskToRestore]);
    }
  };

  const handlePermanentDelete = (taskId: string) => {
    if (confirm('确定要永久删除此任务吗？此操作不可恢复。')) {
      setDeletedTasks(prev => prev.filter(t => t.id !== taskId));
    }
  };

  // 重新创作失败的故事（用于系列规划模式）
  const handleRetryStory = async (storyIndex: number, classicStory: any) => {
    console.log(`[Retry Story] Retrying story ${storyIndex + 1}: ${classicStory.title}`);

    // 获取当前 workflow state 的参数
    const params = {
      country: workflowState.data.country || '中国',
      theme: workflowState.data.theme || '',
    };

    try {
      // 调用复述服务重新创作这个故事
      const retoldStory = await geminiService.agentClassicStoryReteller(
        classicStory,
        params.country,  // cultureContext
        params.country   // country
      );

      // 更新 retoldStories 中对应的故事
      const currentRetoldStories = workflowState.data.retoldStories || [];
      updateWorkflowState({
        data: {
          ...workflowState.data,
          retoldStories: currentRetoldStories.map((s: any, i: number) =>
            i === storyIndex ? { ...s, content: retoldStory, qaReport: null } : s
          )
        }
      });

      console.log(`[Retry Story] Story ${storyIndex + 1} recreated successfully`);
    } catch (error) {
      console.error(`[Retry Story] Failed to retry story ${storyIndex + 1}:`, error);
      alert(`重新创作失败: ${error}`);
    }
  };

  // 删除单个故事（用于删除不满意的故事后重新生成）
  const handleDeleteRetoldStory = (storyId: string, storyIndex: number) => {
    console.log(`[Delete Story] Deleting story ${storyIndex + 1}: ${storyId}`);

    const currentRetoldStories = workflowState.data.retoldStories || [];
    const updatedStories = currentRetoldStories.filter((_: any, i: number) => i !== storyIndex);

    updateWorkflowState({
      data: {
        ...workflowState.data,
        retoldStories: updatedStories
      }
    });

    console.log(`[Delete Story] Story ${storyIndex + 1} deleted. Remaining: ${updatedStories.length} stories`);
  };

  // 补齐缺失故事（重新生成被删除的故事）
  const handleFillMissingStories = async () => {
    const classicStories = workflowState.data.classicStories || [];
    const retoldStories = workflowState.data.retoldStories || [];
    const quantity = workflowState.data.quantity || classicStories.length;
    const missingCount = quantity - retoldStories.length;

    if (missingCount <= 0) {
      alert('没有缺失的故事需要补齐');
      return;
    }

    console.log(`[Fill Missing] Need to generate ${missingCount} missing stories`);

    // 找到需要补齐的故事索引（从已有故事之后开始）
    const startIndex = retoldStories.length;
    const storiesToGenerate = classicStories.slice(startIndex, startIndex + missingCount);

    if (storiesToGenerate.length === 0) {
      alert('没有可用的故事规划数据');
      return;
    }

    alert(`将补齐 ${storiesToGenerate.length} 个故事:\n${storiesToGenerate.map((s: any, i: number) => `${startIndex + i + 1}. ${s.title || s.titleChinese}`).join('\n')}\n\n请点击确定后重新开始任务以生成这些故事。`);
  };

  const activeStory = stories.find(s => s.id === activeStoryId) || null;

  const renderContent = () => {
    switch (currentView) {
      case ViewState.DASHBOARD:
        return <Dashboard onChangeView={setCurrentView} />;
      case ViewState.CREATION:
        return (
          <CreationWizard
            onCancel={() => setCurrentView(ViewState.DASHBOARD)}
            onSubmit={handleCreateTask}
            isSubmitting={isProcessing}
            existingStories={allStoriesForDedup}
          />
        );
      case ViewState.QUEUE:
        return (
          <TaskQueue
            tasks={tasks}
            stories={stories}
            deletedTasks={deletedTasks}
            activeStory={activeStory}
            importedStories={dedupImportedStories}
            onChangeView={setCurrentView}
            onSelectTask={(storyId) => setActiveStoryId(storyId)}
            onCloseStory={() => setActiveStoryId(null)}
            onDeleteTask={handleDeleteTask}
            onRestoreTask={handleRestoreTask}
            onPermanentDelete={handlePermanentDelete}
            onImportStories={handleImportDedupStories}
            onLocalizeStory={handleLocalizeStory}
          />
        );
      case ViewState.MODE_A:
        return (
          <ModeADetailPage
            onBack={() => setCurrentView(ViewState.DASHBOARD)}
            onStartTask={handleCreateTask}
            onViewQueue={() => setCurrentView(ViewState.QUEUE)}
            workflowState={workflowState}
            onWorkflowUpdate={updateWorkflowState}
            currentTaskId={tasks.find(t => t.status === TaskStatus.PROCESSING || t.status === TaskStatus.PENDING_ACTION)?.id}
            onConfirmPlan={resumeUniversalAfterPlanConfirm}
          />
        );
      case ViewState.MODE_B:
        return (
          <ModeBDetailPage
            onBack={() => setCurrentView(ViewState.DASHBOARD)}
            onStartTask={handleCreateTask}
            onViewQueue={() => setCurrentView(ViewState.QUEUE)}
            workflowState={workflowState}
            onWorkflowUpdate={updateWorkflowState}
          />
        );
      case ViewState.MODE_C:
        return (
          <ModeCDetailPage
            onBack={() => setCurrentView(ViewState.DASHBOARD)}
            onStartTask={handleCreateTask}
            onViewQueue={() => setCurrentView(ViewState.QUEUE)}
            workflowState={workflowState}
            onWorkflowUpdate={updateWorkflowState}
            onRetryStory={handleRetryStory}
            onDeleteStory={handleDeleteRetoldStory}
            onFillMissing={handleFillMissingStories}
            addToQueue={addToQueue}
            taskQueue={taskQueue}
          />
        );
      case ViewState.MODE_SCIENCE_SELECT:
        return (
          <ScienceSeriesSelector
            onSelect={(series) => {
              setSelectedScienceSeries(series);
              setCurrentView(ViewState.MODE_SCIENCE);
            }}
            onBack={() => setCurrentView(ViewState.DASHBOARD)}
          />
        );
      case ViewState.MODE_SCIENCE:
        return selectedScienceSeries ? (
          <ScienceDetailPage
            series={selectedScienceSeries}
            onBack={() => setCurrentView(ViewState.DASHBOARD)}
            onChangeSeries={() => setCurrentView(ViewState.MODE_SCIENCE_SELECT)}
            onStartContentGeneration={async (topics, params) => {
              console.log('[Mode S] Start content generation:', topics.length, 'topics');

              // 过滤出已通过 QA 的选题
              const approvedTopics = topics.filter(t => t.qaStatus === 'pass');
              if (approvedTopics.length === 0) {
                alert('没有通过审核的选题，请先生成并审核选题');
                return;
              }

              try {
                // 调用内容生成工作流
                const results = await runScienceContentWorkflow(
                  params.series,
                  approvedTopics,
                  params.ageGroup,
                  2, // maxRetries
                  (current, total, topic) => {
                    console.log(`[Mode S] Generating ${current}/${total}: ${topic.title}`);
                  }
                );

                console.log('[Mode S] Content generation complete:', results.length, 'items');

                // TODO: 保存结果到 stories 或显示在 UI 中
                if (results.length > 0) {
                  alert(`成功生成 ${results.length} 个科普内容！\n\n通过 QA: ${results.filter(r => r.qaResult.overallPass).length} 个`);
                }
              } catch (error) {
                console.error('[Mode S] Content generation failed:', error);
                alert(`内容生成失败: ${error instanceof Error ? error.message : String(error)}`);
              }
            }}
          />
        ) : (
          <ScienceSeriesSelector
            onSelect={(series) => {
              setSelectedScienceSeries(series);
            }}
            onBack={() => setCurrentView(ViewState.DASHBOARD)}
          />
        );
      case ViewState.MODE_D:
        return (
          <ModeDDetailPage
            onBack={() => setCurrentView(ViewState.DASHBOARD)}
            stories={stories}  // 传递故事库数据
            preselectedStoryId={preselectedLocalizeStoryId}  // 预选故事ID
            onClearPreselected={() => setPreselectedLocalizeStoryId(null)}  // 清除预选
            modeDTaskState={modeDTaskState}  // 传递全局任务状态
            onStartLocalization={(stories, targetLanguages, sourceLanguageMode, adaptationStrategy, targetCountryPerLanguage, resumeCheckpointId) => {
              console.log('[Mode D] Starting localization (background):', {
                storyCount: stories.length,
                targetLanguages,
                sourceLanguageMode,
                adaptationStrategy,
                targetCountryPerLanguage,
                resumeCheckpointId: resumeCheckpointId || 'new'
              });

              const modeDStoryTitle = stories.length === 1 ? stories[0].title : `${stories.length}篇故事`;
              let taskId: string;

              // 检查点恢复模式：不创建新任务
              if (resumeCheckpointId) {
                console.log('[Mode D] Resume mode - skipping new task creation');
                taskId = `RESUME-${resumeCheckpointId}`;  // 使用恢复标识

                // 设置 Mode D 后台任务状态（恢复模式）
                setModeDTaskState({
                  isRunning: true,
                  checkpointId: resumeCheckpointId,
                  progress: {
                    total: stories.length * targetLanguages.length,
                    completed: 0, passed: 0, failed: 0, needsReview: 0, inProgress: 0  // 会被 batchLocalize 重新计算
                  },
                  taskId,
                  taskName: `[恢复] ${modeDStoryTitle}`,
                  startedAt: new Date().toISOString()
                });
              } else {
                // 新任务模式：创建新任务
                const todayD = new Date().toLocaleDateString('zh-CN');
                const todayModeDTasks = tasks.filter(t => {
                  const taskDate = new Date(t.createdAt).toLocaleDateString('zh-CN');
                  return taskDate === todayD && t.batchName?.includes('本土化');
                });
                const uniqueModeDIds = new Set(todayModeDTasks.map(t => t.batchId));
                const modeDNumber = uniqueModeDIds.size + 1;

                taskId = `T-${Date.now()}`;
                const newTask: Task = {
                  id: taskId,
                  name: `${modeDStoryTitle} (1/${stories.length})`,
                  mode: StoryMode.A_INDEPENDENT,
                  targetCountry: targetLanguages.join(', '),
                  progress: 0,
                  total: stories.length * targetLanguages.length,
                  status: TaskStatus.PROCESSING,
                  stage: TaskStage.INIT,
                  createdAt: new Date().toISOString(),
                  batchId: `B-${Date.now()}`,
                  batchName: `本土化 · #${modeDNumber}`,
                  theme: modeDStoryTitle
                };
                setTasks(prev => [newTask, ...prev]);

                // 设置 Mode D 后台任务状态（新任务模式）
                setModeDTaskState({
                  isRunning: true,
                  checkpointId: null,
                  progress: {
                    total: stories.length * targetLanguages.length,
                    completed: 0, passed: 0, failed: 0, needsReview: 0, inProgress: 0
                  },
                  taskId,
                  taskName: modeDStoryTitle,
                  startedAt: new Date().toISOString()
                });
              }

              // 转换为 LocalizationImportedStory 类型
              const localizationStories: LocalizationImportedStory[] = stories.map(s => ({
                title: s.title,
                storyText: s.storyText || '',
                ageGroup: s.ageGroup,
                sourceLanguage: sourceLanguageMode !== 'auto' ? sourceLanguageMode : undefined
              }));

              // 非阻塞启动后台任务
              batchLocalize(
                localizationStories,
                targetLanguages,
                (progress: BatchProgress) => {
                  console.log('[Mode D] Progress:', progress);
                  updateModeDProgress(progress);
                  // 更新任务进度
                  const percent = progress.total > 0 ? Math.round(progress.completed / progress.total * 100) : 0;
                  setTasks(prev => prev.map(t =>
                    t.id === taskId
                      ? { ...t, progress: percent, name: `${modeDStoryTitle} (${progress.completed}/${progress.total})` }
                      : t
                  ));
                },
                adaptationStrategy,
                targetCountryPerLanguage,
                resumeCheckpointId,
                (cpId) => {
                  console.log('[Mode D] Checkpoint created/resumed:', cpId);
                  setModeDTaskState(prev => ({ ...prev, checkpointId: cpId }));
                }
              ).then(({ results, checkpointId }) => {
                console.log('[Mode D] Batch completed. Checkpoint:', checkpointId);

                // 处理结果
                const totalResults = Array.from(results.values()).reduce((sum, map) => sum + map.size, 0);
                let passedCount = 0;
                let needsReviewCount = 0;

                const storiesToCreate: Story[] = [];
                const baseTimestamp = Date.now();

                results.forEach((langResults, storyIndex) => {
                  langResults.forEach((result, targetLang) => {
                    if (result.success) passedCount++;
                    if (result.needsHumanReview) needsReviewCount++;

                    if (result.story && result.story.length > 0) {
                      const originalStory = localizationStories[storyIndex];
                      const storyId = `S-${baseTimestamp}-${storyIndex}-${targetLang}`;
                      // 优先使用本土化标题，没有则用原标题+语言后缀
                      const storyTitle = result.localizedTitle || `${originalStory?.title || 'Story'} (${targetLang})`;
                      const newStory: Story = {
                        id: storyId,
                        taskId: taskId,
                        title: storyTitle,
                        targetLang: result.story,
                        // 使用中文翻译；如果目标语言是中文则为空（targetLang就是中文）
                        sourceLang: result.chineseTranslation || (targetLang === 'Chinese' ? '' : ''),
                        targetCountry: targetLang,
                        mode: StoryMode.A_INDEPENDENT,
                        createdAt: new Date().toISOString(),
                        annotations: [],
                        qaReport: result.qaResult ? {
                          overallPass: result.qaResult.passed,
                          consistency: result.qaResult.overallScore || 0,
                          safety: result.qaResult.dimensions?.childAppropriateness?.score || 80,
                          narrative: result.qaResult.dimensions?.languageNaturalness?.score || 80,
                          culture: result.qaResult.dimensions?.culturalAdaptation?.score || 80,
                          formatting: result.qaResult.dimensions?.formatCompliance?.score || 80,
                          lexile: 0,
                          audio: 0
                        } : undefined
                      };
                      storiesToCreate.push(newStory);
                    }
                  });
                });

                if (storiesToCreate.length > 0) {
                  setStories(prev => [...storiesToCreate, ...prev]);
                }

                setTasks(prev => prev.map(t =>
                  t.id === taskId
                    ? {
                      ...t,
                      status: TaskStatus.COMPLETED,
                      stage: TaskStage.DONE,
                      progress: 100,
                      storyId: storiesToCreate.length > 0 ? storiesToCreate[0].id : undefined
                    }
                    : t
                ));

                // P2: 任务完成时自动清理检查点
                if (checkpointId) {
                  checkpointService.deleteCheckpoint(checkpointId).catch(err => {
                    console.warn('[Mode D] Failed to delete checkpoint after completion:', err);
                  });
                }

                // 重置 Mode D 任务状态
                setModeDTaskState({
                  isRunning: false,
                  checkpointId: null,
                  progress: { total: 0, completed: 0, passed: 0, failed: 0, needsReview: 0, inProgress: 0 },
                  taskId: null,
                  taskName: null,
                  startedAt: null
                });

                console.log(`[Mode D] 本土化完成! 总计: ${totalResults}, 通过: ${passedCount}, 待复核: ${needsReviewCount}`);
              }).catch((error) => {
                console.error('[Mode D] Localization failed:', error);

                setTasks(prev => prev.map(t =>
                  t.id === taskId
                    ? { ...t, status: TaskStatus.FAILED, stage: TaskStage.DONE, errorMessage: String(error) }
                    : t
                ));

                // 重置状态但保留 checkpointId 以便重试
                setModeDTaskState(prev => ({
                  ...prev,
                  isRunning: false
                }));
              });
            }}
          />
        );
      case ViewState.SERIES_MANAGER:
        return (
          <SeriesManager
            onBack={() => setCurrentView(ViewState.DASHBOARD)}
            stories={stories}
            onDeleteStories={(ids) => setStories(prev => prev.filter(s => !ids.includes(s.id)))}
          />
        );
      case ViewState.SETTINGS:
      case ViewState.SETTINGS_API:
        // API 配置页面
        return <SettingsAPIPage />;
      case ViewState.SETTINGS_AUDIO:
        // 音频工作台页面
        return <SettingsAudioPage stories={stories} importedStories={importedStories} />;
      case ViewState.SETTINGS_PROMPT:
        // Prompt 实验室页面
        return <SettingsPromptPage />;
      default:
        return <Dashboard onChangeView={setCurrentView} />;
    }
  };

  // No more full-screen special cases (WORKBENCH and PROMPT_LAB removed)
  if (false) {
    return renderContent();
  }

  return (
    <>
      <Layout currentView={currentView} onChangeView={setCurrentView}>
        {renderContent()}
      </Layout>

      {/* IP 审核弹窗 */}
      {pendingIPBible && (
        <IPReviewModal
          ipBible={pendingIPBible}
          isOpen={showIPReviewModal}
          onConfirm={handleIPConfirmed}
          onCancel={handleIPCancel}
        />
      )}

      {/* Mode B 2.0 概念选择对话框 */}
      {pendingConcepts && (
        <ConceptSelector
          concepts={pendingConcepts}
          isOpen={showConceptSelector}
          onSelect={handleConceptSelect}
          onClose={handleConceptCancel}
        />
      )}

      {/* 全局音频播放器 */}
      <GlobalAudioPlayer />

      {/* 历史评分侧边栏 */}
      <TaskHistorySidebar
        history={taskHistory}
        onClearHistory={clearTaskHistory}
        isVisible={isHistorySidebarVisible}
        onToggleVisibility={() => setIsHistorySidebarVisible(prev => !prev)}
      />
    </>
  );
}

// 用 AudioProvider 包装 App
const AppWithAudio: React.FC = () => (
  <AudioProvider>
    <App />
  </AudioProvider>
);

export default AppWithAudio;
