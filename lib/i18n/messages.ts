import type { Locale } from "./locale";

export const ERROR_CODES = [
  "auth.invalid",
  "auth.required",
  "auth.secret",
  "content.body",
  "content.excerpt",
  "content.missing",
  "content.parent",
  "content.slug",
  "content.slugReserved",
  "content.slugTaken",
  "content.slugUnique",
  "content.status",
  "content.title",
  "media.missing",
  "media.path",
  "media.required",
  "media.size",
  "media.type",
  "menu.item",
  "menu.itemMissing",
  "menu.missing",
  "menu.name",
  "menu.objectMissing",
  "menu.parent",
  "menu.slug",
  "menu.type",
  "menu.url",
  "settings.dateFormat",
  "settings.description",
  "settings.media",
  "settings.name",
  "settings.perPage",
  "settings.timeFormat",
  "settings.timezone",
  "setup.done",
  "term.default",
  "term.description",
  "term.missing",
  "term.name",
  "term.parent",
  "term.slug",
  "user.displayName",
  "user.email",
  "user.emailTaken",
  "user.lastAdmin",
  "user.login",
  "user.loginTaken",
  "user.missing",
  "user.password",
  "user.passwordMismatch",
  "user.passwordRequired",
  "user.role",
  "user.selfDelete",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

const ERROR_CODE_SET: ReadonlySet<string> = new Set(ERROR_CODES);

export function isErrorCode(code: string): code is ErrorCode {
  return ERROR_CODE_SET.has(code);
}

export type Messages = {
  meta: {
    admin: string;
    pages: {
      editPage: string;
      editPost: string;
      editUser: string;
      login: string;
      media: string;
      menus: string;
      newPage: string;
      newPost: string;
      newUser: string;
      overview: string;
      pages: string;
      categories: string;
      posts: string;
      roles: string;
      settings: string;
      tags: string;
      setup: string;
      users: string;
    };
  };
  nav: {
    loading: string;
    loadingAdmin: string;
    allUsers: string;
    appearance: string;
    categories: string;
    logout: string;
    media: string;
    menus: string;
    overview: string;
    pages: string;
    posts: string;
    roles: string;
    settings: string;
    tags: string;
    users: string;
    viewSite: string;
  };
  locale: { en: string; label: string; zhCN: string };
  common: {
    backOverview: string;
    cancel: string;
    confirmDelete: string;
    confirmPermanentDelete: string;
    confirmTrash: string;
    create: string;
    createNamed: string;
    date: string;
    delete: string;
    editNamed: string;
    emptyNamed: string;
    errorFallback: string;
    errorTitle: string;
    id: string;
    noResultsNamed: string;
    notFound: string;
    retry: string;
    save: string;
    saved: string;
    status: string;
    submitting: string;
    title: string;
    untitled: string;
    view: string;
  };
  content: {
    addMedia: string;
    alt: string;
    body: string;
    bold: string;
    blocks: string;
    deletePermanently: string;
    deleted: string;
    draft: string;
    editorError: string;
    excerpt: string;
    featuredImage: string;
    future: string;
    heading: string;
    image: string;
    insert: string;
    insertImage: string;
    italic: string;
    link: string;
    linkInvalid: string;
    linkUrl: string;
    list: string;
    noFeaturedImage: string;
    noMedia: string;
    noParent: string;
    noMediaResults: string;
    numbered: string;
    page: string;
    parentPage: string;
    pending: string;
    permalink: string;
    post: string;
    preview: string;
    private: string;
    publish: string;
    publishBox: string;
    readMore: string;
    remove: string;
    removeFeaturedImage: string;
    replaceFeaturedImage: string;
    restore: string;
    restored: string;
    searchMedia: string;
    setFeaturedImage: string;
    slug: string;
    slugHint: string;
    startWriting: string;
    subheading: string;
    toolbarToggle: string;
    trash: string;
    trashAction: string;
    trashed: string;
  };
  filters: {
    all: string;
    allCategories: string;
    category: string;
    draft: string;
    filterButton: string;
    mine: string;
    published: string;
    searchButton: string;
    searchPlaceholder: string;
    trash: string;
  };
  users: {
    administrator: string;
    author: string;
    confirmPassword: string;
    contributor: string;
    displayName: string;
    editor: string;
    email: string;
    login: string;
    newPassword: string;
    password: string;
    passwordOptional: string;
    role: string;
    subscriber: string;
    unset: string;
  };
  roles: {
    capability: string;
    capabilities: string;
    documentation: string;
    granted: string;
    level: string;
    levelNote: string;
    notGranted: string;
    role: string;
    roleSlug: string;
    roles: string;
    userCount: string;
  };
  media: { empty: string; hint: string; image: string; upload: string; uploaded: string };
  menus: {
    actions: string;
    addItem: string;
    addSelected: string;
    addMenu: string;
    category: string;
    chooseMenu: string;
    custom: string;
    customUrl: string;
    dragHint: string;
    editTab: string;
    empty: string;
    items: string;
    location: string;
    locationHint: string;
    locationName: string;
    locationsTab: string;
    menuName: string;
    menuStructure: string;
    menus: string;
    moveDown: string;
    moveToRoot: string;
    moveUp: string;
    newTab: string;
    noMenus: string;
    object: string;
    page: string;
    parent: string;
    post: string;
    primary: string;
    sameTab: string;
    selectMenu: string;
    target: string;
    title: string;
    type: string;
  };
  settings: {
    choose: string;
    dateFormat: string;
    description: string;
    iconHint: string;
    logoHint: string;
    name: string;
    perPage: string;
    preview: string;
    remove: string;
    siteIcon: string;
    siteLogo: string;
    timeFormat: string;
    timezone: string;
  };
  terms: {
    addCategory: string;
    addTag: string;
    category: string;
    categoryHint: string;
    count: string;
    defaultCategory: string;
    description: string;
    descriptionHint: string;
    edit: string;
    emptyTags: string;
    name: string;
    newTag: string;
    none: string;
    parent: string;
    slug: string;
    slugHint: string;
    tag: string;
    tagHint: string;
  };
  rest: { forbidden: string; invalidId: string; unauthorized: string };
  login: { password: string; submit: string; title: string; username: string };
  setup: {
    confirm: string;
    displayName: string;
    email: string;
    intro: string;
    password: string;
    submit: string;
    title: string;
    username: string;
  };
  errors: Record<ErrorCode, string>;
};

export function fill(template: string, name: string) {
  return template.replaceAll("{name}", name);
}

export function errorText(messages: Messages, code: string) {
  return isErrorCode(code) ? messages.errors[code] : code;
}

export function getMessages(locale: Locale): Messages {
  return locale === "en" ? en : zhCN;
}

export const zhCN: Messages = {
  meta: {
    admin: "后台",
    pages: {
      editPage: "编辑页面",
      editPost: "编辑文章",
      editUser: "编辑用户",
      login: "登录",
      media: "媒体",
      menus: "菜单",
      newPage: "新建页面",
      newPost: "新建文章",
      newUser: "新建用户",
      overview: "概览",
      categories: "分类",
      pages: "页面",
      posts: "文章",
      roles: "角色与权限",
      settings: "设置",
      tags: "标签",
      setup: "初始化",
      users: "用户",
    },
  },
  nav: {
    loading: "正在加载…",
    loadingAdmin: "正在加载后台…",
    allUsers: "所有用户",
    appearance: "外观",
    categories: "分类",
    logout: "退出",
    media: "媒体",
    menus: "菜单",
    overview: "概览",
    pages: "页面",
    posts: "文章",
    roles: "角色与权限",
    settings: "设置",
    tags: "标签",
    users: "用户",
    viewSite: "查看站点",
  },
  locale: { en: "English", label: "显示语言", zhCN: "中文" },
  common: {
    backOverview: "返回概览",
    cancel: "取消",
    confirmDelete: "确定删除？",
    confirmPermanentDelete: "确定永久删除？此操作不可撤销。",
    confirmTrash: "确定移入回收站？",
    create: "创建",
    createNamed: "新建{name}",
    date: "日期",
    delete: "删除",
    editNamed: "编辑{name}",
    emptyNamed: "还没有{name}。",
    errorFallback: "请稍后重试。",
    errorTitle: "后台出错了",
    id: "ID",
    noResultsNamed: "没有找到匹配的{name}。",
    notFound: "没有找到",
    retry: "重试",
    save: "保存",
    saved: "已保存。",
    status: "状态",
    submitting: "正在提交…",
    title: "标题",
    untitled: "（无标题）",
    view: "查看",
  },
  content: {
    addMedia: "添加媒体",
    alt: "替代文本",
    body: "正文",
    bold: "加粗",
    blocks: "页面区块（Puck）",
    deletePermanently: "永久删除",
    deleted: "已永久删除{name}。",
    draft: "草稿",
    editorError: "编辑器出错了，请刷新页面。",
    excerpt: "摘要",
    featuredImage: "特色图片",
    future: "定时",
    heading: "标题",
    image: "图片",
    insert: "插入",
    insertImage: "插入图片",
    italic: "斜体",
    link: "链接",
    linkInvalid: "链接需要以 /、http://、https:// 或 mailto: 开头。",
    linkUrl: "链接地址",
    list: "列表",
    noFeaturedImage: "尚未设置特色图片。",
    noMedia: "媒体库还没有图片。",
    noParent: "（顶层页面）",
    noMediaResults: "没有匹配的媒体。",
    numbered: "编号",
    page: "页面",
    parentPage: "父级页面",
    pending: "待审核",
    permalink: "公开地址",
    post: "文章",
    preview: "预览",
    private: "私密",
    publish: "已发布",
    publishBox: "发布",
    readMore: "插入更多标签",
    remove: "移除",
    removeFeaturedImage: "移除特色图片",
    replaceFeaturedImage: "更换特色图片",
    restore: "恢复",
    restored: "已恢复{name}。",
    searchMedia: "搜索媒体",
    setFeaturedImage: "设置特色图片",
    slug: "别名",
    slugHint: "留空时根据标题生成。可使用中文、英文、数字、下划线和连字符。",
    startWriting: "开始写正文",
    subheading: "小标题",
    toolbarToggle: "显示/隐藏工具栏",
    trash: "回收站",
    trashAction: "移入回收站",
    trashed: "已将{name}移入回收站。",
  },
  filters: {
    all: "全部",
    allCategories: "全部分类",
    category: "分类",
    draft: "草稿",
    filterButton: "筛选",
    mine: "我的",
    published: "已发布",
    searchButton: "搜索{name}",
    searchPlaceholder: "搜索{name}",
    trash: "回收站",
  },
  users: {
    administrator: "管理员",
    author: "作者",
    confirmPassword: "确认密码",
    contributor: "投稿者",
    displayName: "显示名",
    editor: "编辑",
    email: "邮箱",
    login: "登录名",
    newPassword: "新密码",
    password: "密码",
    passwordOptional: "密码留空则保持不变。",
    role: "角色",
    subscriber: "订阅者",
    unset: "未设置",
  },
  roles: {
    capability: "权限",
    capabilities: "权限数",
    documentation: "WordPress 文档",
    granted: "已授予",
    level: "级别",
    levelNote: "表中仅列出具体权限，不包含旧版的 level_* 层级权限。",
    notGranted: "未授予",
    role: "角色",
    roleSlug: "标识",
    roles: "角色列表",
    userCount: "用户数",
  },
  media: {
    empty: "还没有媒体。",
    hint: "支持 JPEG、PNG、GIF 和 WebP，最大 5 MB。",
    image: "图片",
    upload: "上传",
    uploaded: "已上传。",
  },
  menus: {
    actions: "操作",
    addItem: "添加菜单项",
    addMenu: "新建菜单",
    addSelected: "添加到菜单",
    category: "分类",
    chooseMenu: "选择菜单",
    custom: "自定义链接",
    customUrl: "自定义链接地址",
    dragHint: "拖动菜单项可调整顺序；拖到另一项中间可设为子菜单。",
    editTab: "编辑菜单",
    empty: "这个菜单还没有菜单项。",
    items: "菜单项",
    location: "菜单位置",
    locationHint: "前台顶栏显示此处选择的菜单。",
    locationName: "位置",
    locationsTab: "管理位置",
    menuName: "菜单名称",
    menuStructure: "菜单结构",
    menus: "菜单",
    moveDown: "下移",
    moveToRoot: "拖到此处移到顶层",
    moveUp: "上移",
    newTab: "新窗口打开",
    noMenus: "还没有菜单。",
    object: "链接对象",
    page: "页面",
    parent: "父菜单项",
    post: "文章",
    primary: "顶栏",
    sameTab: "当前窗口",
    selectMenu: "选择一个菜单",
    target: "打开方式",
    title: "导航文字",
    type: "菜单项类型",
  },
  settings: {
    choose: "选择",
    dateFormat: "日期格式",
    description: "站点描述",
    iconHint: "显示在浏览器标签上，建议使用正方形图片。",
    logoHint: "显示在前台页眉。未设置时显示站点名称。",
    name: "站点名称",
    perPage: "每页文章数",
    preview: "预览",
    remove: "移除",
    siteIcon: "站点图标",
    siteLogo: "站点 Logo",
    timeFormat: "时间格式",
    timezone: "时区",
  },
  terms: {
    addCategory: "添加新分类",
    addTag: "添加新标签",
    category: "分类",
    categoryHint: "不选分类时归入默认分类。",
    count: "数量",
    defaultCategory: "默认",
    description: "描述",
    descriptionHint: "描述默认不在页面上显示。",
    edit: "编辑",
    emptyTags: "还没有标签。",
    name: "名称",
    newTag: "新标签",
    none: "无",
    parent: "父级",
    slug: "别名",
    slugHint: "留空时根据名称生成。只能包含文字、数字、下划线和连字符。",
    tag: "标签",
    tagHint: "多个标签用中文或英文逗号分隔。",
  },
  rest: {
    forbidden: "你没有权限执行此操作。",
    invalidId: "文章 ID 无效。",
    unauthorized: "需要登录。",
  },
  login: { password: "密码", submit: "登录", title: "登录", username: "登录名" },
  setup: {
    confirm: "确认密码",
    displayName: "显示名",
    email: "邮箱",
    intro: "这是站点的第一位用户。",
    password: "密码",
    submit: "创建并进入",
    title: "创建管理员",
    username: "登录名",
  },
  errors: {
    "auth.invalid": "登录名或密码不正确。",
    "auth.required": "请输入登录名和密码。",
    "auth.secret": "生产环境必须设置 AUTH_SECRET。",
    "content.body": "正文不能超过 100000 个字符。",
    "content.excerpt": "摘要不能超过 500 个字符。",
    "content.missing": "内容不存在。",
    "content.parent": "父级页面无效。",
    "content.slug": "别名只能包含文字、数字、下划线和连字符。",
    "content.slugReserved": "这个别名不可用。",
    "content.slugTaken": "别名已被使用。",
    "content.slugUnique": "无法生成唯一别名。",
    "content.status": "请选择状态。",
    "content.title": "标题需要 1 到 200 个字符。",
    "term.default": "不能删除默认分类。",
    "term.description": "描述不能超过 10000 个字符。",
    "term.missing": "分类或标签不存在。",
    "term.name": "名称需要 1 到 200 个字符。",
    "term.parent": "父级分类无效。",
    "term.slug": "别名无效或已被使用。",
    "media.missing": "媒体不存在。",
    "media.path": "媒体路径无效。",
    "media.required": "请选择图片。",
    "media.size": "图片不能超过 5 MB。",
    "media.type": "只支持 JPEG、PNG、GIF 和 WebP。",
    "menu.item": "菜单项标题无效。",
    "menu.itemMissing": "菜单项不存在。",
    "menu.missing": "菜单不存在。",
    "menu.name": "菜单名称需要 1 到 200 个字符。",
    "menu.objectMissing": "所链接的对象不存在或未发布。",
    "menu.parent": "菜单父级无效。",
    "menu.slug": "菜单别名无效或已被使用。",
    "menu.type": "菜单项类型无效。",
    "menu.url": "自定义链接地址不能为空。",
    "settings.dateFormat": "日期格式无效。",
    "settings.description": "站点描述不能超过 500 个字符。",
    "settings.media": "请从媒体库选择一张图片。",
    "settings.name": "站点名称需要 1 到 200 个字符。",
    "settings.perPage": "每页文章数必须是 1 到 100 的整数。",
    "settings.timeFormat": "时间格式无效。",
    "settings.timezone": "时区无效。",
    "setup.done": "已经完成初始化。",
    "user.displayName": "显示名需要 1 到 250 个字符。",
    "user.email": "请填写有效的邮箱。",
    "user.emailTaken": "邮箱已被使用。",
    "user.lastAdmin": "至少保留一位管理员。",
    "user.login": "登录名需要 3 到 60 位，只能包含字母、数字、点、下划线和连字符。",
    "user.loginTaken": "登录名已被使用。",
    "user.missing": "用户不存在。",
    "user.password": "密码需要 8 到 200 位。",
    "user.passwordMismatch": "两次输入的密码不一致。",
    "user.passwordRequired": "请设置密码。",
    "user.role": "请选择角色。",
    "user.selfDelete": "不能删除当前登录用户。",
  },
};

const en: Messages = {
  meta: {
    admin: "Admin",
    pages: {
      editPage: "Edit page",
      editPost: "Edit post",
      editUser: "Edit user",
      login: "Log in",
      media: "Media",
      menus: "Menus",
      newPage: "New page",
      newPost: "New post",
      newUser: "New user",
      overview: "Overview",
      categories: "Categories",
      pages: "Pages",
      posts: "Posts",
      roles: "Roles & Capabilities",
      settings: "Settings",
      tags: "Tags",
      setup: "Setup",
      users: "Users",
    },
  },
  nav: {
    loading: "Loading…",
    loadingAdmin: "Loading admin…",
    allUsers: "All Users",
    appearance: "Appearance",
    categories: "Categories",
    logout: "Log out",
    media: "Media",
    menus: "Menus",
    overview: "Overview",
    pages: "Pages",
    posts: "Posts",
    roles: "Roles & Capabilities",
    settings: "Settings",
    tags: "Tags",
    users: "Users",
    viewSite: "View site",
  },
  locale: { en: "English", label: "Display language", zhCN: "中文" },
  common: {
    backOverview: "Back to overview",
    cancel: "Cancel",
    confirmDelete: "Delete this item?",
    confirmPermanentDelete: "Delete permanently? This cannot be undone.",
    confirmTrash: "Move this item to the trash?",
    create: "Create",
    createNamed: "New {name}",
    date: "Date",
    delete: "Delete",
    editNamed: "Edit {name}",
    emptyNamed: "No {name} yet.",
    errorFallback: "Please try again.",
    errorTitle: "Something went wrong",
    id: "ID",
    noResultsNamed: "No matching {name} found.",
    notFound: "Not found",
    retry: "Try again",
    save: "Save",
    saved: "Saved.",
    status: "Status",
    submitting: "Submitting…",
    title: "Title",
    untitled: "(Untitled)",
    view: "View",
  },
  content: {
    addMedia: "Add Media",
    alt: "Alt text",
    body: "Content",
    bold: "Bold",
    blocks: "Page blocks (Puck)",
    deletePermanently: "Delete permanently",
    deleted: "{name} deleted permanently.",
    draft: "Draft",
    editorError: "The editor failed. Refresh the page.",
    excerpt: "Excerpt",
    featuredImage: "Featured image",
    future: "Scheduled",
    heading: "Heading",
    image: "Image",
    insert: "Insert",
    insertImage: "Insert image",
    italic: "Italic",
    link: "Link",
    linkInvalid: "Links must start with /, http://, https://, or mailto:.",
    linkUrl: "Link URL",
    list: "List",
    noFeaturedImage: "No featured image set.",
    noMedia: "The media library has no images.",
    noParent: "(top level)",
    noMediaResults: "No matching media.",
    numbered: "Numbered",
    page: "page",
    parentPage: "Parent page",
    pending: "Pending review",
    permalink: "Permalink",
    post: "post",
    preview: "Preview",
    private: "Private",
    publish: "Published",
    publishBox: "Publish",
    readMore: "Insert Read More tag",
    remove: "Remove",
    removeFeaturedImage: "Remove featured image",
    replaceFeaturedImage: "Replace featured image",
    restore: "Restore",
    restored: "{name} restored.",
    searchMedia: "Search media",
    setFeaturedImage: "Set featured image",
    slug: "Slug",
    slugHint: "Leave this blank to generate it from the title. Chinese letters are allowed.",
    startWriting: "Start writing",
    subheading: "Subheading",
    toolbarToggle: "Toolbar Toggle",
    trash: "Trash",
    trashAction: "Move to trash",
    trashed: "{name} moved to the trash.",
  },
  filters: {
    all: "All",
    allCategories: "All categories",
    category: "Category",
    draft: "Drafts",
    filterButton: "Filter",
    mine: "Mine",
    published: "Published",
    searchButton: "Search {name}",
    searchPlaceholder: "Search {name}",
    trash: "Trash",
  },
  users: {
    administrator: "Administrator",
    author: "Author",
    confirmPassword: "Confirm password",
    contributor: "Contributor",
    displayName: "Display name",
    editor: "Editor",
    email: "Email",
    login: "Username",
    newPassword: "New password",
    password: "Password",
    passwordOptional: "Leave the password blank to keep it.",
    role: "Role",
    subscriber: "Subscriber",
    unset: "Not set",
  },
  roles: {
    capability: "Capability",
    capabilities: "Capabilities",
    documentation: "WordPress Documentation",
    granted: "Granted",
    level: "Level",
    levelNote: "Only concrete capabilities are listed; legacy level_* capabilities are omitted.",
    notGranted: "Not granted",
    role: "Role",
    roleSlug: "Slug",
    roles: "Roles",
    userCount: "Users",
  },
  media: {
    empty: "No media yet.",
    hint: "JPEG, PNG, GIF, and WebP. Maximum 5 MB.",
    image: "Image",
    upload: "Upload",
    uploaded: "Uploaded.",
  },
  menus: {
    actions: "Actions",
    addItem: "Add menu item",
    addMenu: "New menu",
    addSelected: "Add to menu",
    category: "Category",
    chooseMenu: "Select menu",
    custom: "Custom link",
    customUrl: "Custom link URL",
    dragHint: "Drag items to reorder; drop in the middle of another item to make it a child.",
    editTab: "Edit Menus",
    empty: "This menu has no items yet.",
    items: "Menu items",
    location: "Menu location",
    locationHint: "The menu selected here appears in the site header.",
    locationName: "Location",
    locationsTab: "Manage Locations",
    menuName: "Menu name",
    menuStructure: "Menu structure",
    menus: "Menus",
    moveDown: "Move down",
    moveToRoot: "Drop here to move to top level",
    moveUp: "Move up",
    newTab: "Open in new tab",
    noMenus: "No menus yet.",
    object: "Linked object",
    page: "Page",
    parent: "Parent menu item",
    post: "Post",
    primary: "Primary",
    sameTab: "Same tab",
    selectMenu: "Select a menu",
    target: "Target",
    title: "Navigation label",
    type: "Item type",
  },
  settings: {
    choose: "Choose",
    dateFormat: "Date format",
    description: "Tagline",
    iconHint: "Shown on the browser tab. A square image works best.",
    logoHint: "Shown in the site header. The site title is used when this is empty.",
    name: "Site title",
    perPage: "Posts per page",
    preview: "Preview",
    remove: "Remove",
    siteIcon: "Site icon",
    siteLogo: "Logo",
    timeFormat: "Time format",
    timezone: "Timezone",
  },
  terms: {
    addCategory: "Add new category",
    addTag: "Add new tag",
    category: "category",
    categoryHint: "If none are checked, the default category is used.",
    count: "Count",
    defaultCategory: "Default",
    description: "Description",
    descriptionHint: "The description is not shown on the site by default.",
    edit: "Edit",
    emptyTags: "No tags yet.",
    name: "Name",
    newTag: "New tag",
    none: "None",
    parent: "Parent",
    slug: "Slug",
    slugHint:
      "Leave this blank to generate it from the name. Use letters, numbers, underscores, and hyphens.",
    tag: "tag",
    tagHint: "Separate tags with commas.",
  },
  rest: {
    forbidden: "You are not allowed to do this.",
    invalidId: "Invalid post ID.",
    unauthorized: "You are not currently logged in.",
  },
  login: { password: "Password", submit: "Log in", title: "Log in", username: "Username" },
  setup: {
    confirm: "Confirm password",
    displayName: "Display name",
    email: "Email",
    intro: "This is the first user on the site.",
    password: "Password",
    submit: "Create and continue",
    title: "Create administrator",
    username: "Username",
  },
  errors: {
    "auth.invalid": "The username or password is incorrect.",
    "auth.required": "Enter a username and password.",
    "auth.secret": "AUTH_SECRET is required in production.",
    "content.body": "Content must be 100000 characters or fewer.",
    "content.excerpt": "The excerpt must be 500 characters or fewer.",
    "content.missing": "That content does not exist.",
    "content.parent": "That parent page is not valid.",
    "content.slug": "Slugs can only contain letters, numbers, underscores, and hyphens.",
    "content.slugReserved": "This slug is not available.",
    "content.slugTaken": "This slug is already in use.",
    "content.slugUnique": "Could not generate a unique slug.",
    "content.status": "Choose a status.",
    "content.title": "The title must be 1 to 200 characters.",
    "term.default": "The default category cannot be deleted.",
    "term.description": "The description must be 10000 characters or fewer.",
    "term.missing": "That category or tag does not exist.",
    "term.name": "The name must be 1 to 200 characters.",
    "term.parent": "That parent category is not valid.",
    "term.slug": "That slug is invalid or already in use.",
    "media.missing": "That media item does not exist.",
    "media.path": "The media path is invalid.",
    "media.required": "Choose an image.",
    "media.size": "Images must be 5 MB or smaller.",
    "media.type": "Only JPEG, PNG, GIF, and WebP are supported.",
    "menu.item": "The navigation label is invalid.",
    "menu.itemMissing": "That menu item does not exist.",
    "menu.missing": "That menu does not exist.",
    "menu.name": "The menu name must be 1 to 200 characters.",
    "menu.objectMissing": "The linked object does not exist or is not published.",
    "menu.parent": "The parent menu item is invalid.",
    "menu.slug": "That menu slug is invalid or already in use.",
    "menu.type": "The menu item type is invalid.",
    "menu.url": "Custom link URL cannot be empty.",
    "settings.dateFormat": "The date format is invalid.",
    "settings.description": "The tagline must be 500 characters or fewer.",
    "settings.media": "Choose an image from the media library.",
    "settings.name": "The site title must be 1 to 200 characters.",
    "settings.perPage": "Posts per page must be an integer from 1 to 100.",
    "settings.timeFormat": "The time format is invalid.",
    "settings.timezone": "The timezone is invalid.",
    "setup.done": "Setup is already complete.",
    "user.displayName": "The display name must be 1 to 250 characters.",
    "user.email": "Enter a valid email address.",
    "user.emailTaken": "That email is already in use.",
    "user.lastAdmin": "At least one administrator is required.",
    "user.login":
      "Usernames must be 3 to 60 characters and contain only letters, numbers, dots, underscores, and hyphens.",
    "user.loginTaken": "That username is already in use.",
    "user.missing": "That user does not exist.",
    "user.password": "Passwords must be 8 to 200 characters.",
    "user.passwordMismatch": "The passwords do not match.",
    "user.passwordRequired": "Set a password.",
    "user.role": "Choose a role.",
    "user.selfDelete": "You cannot delete the user you are logged in as.",
  },
};

export function roleLabel(messages: Messages, slug: string, fallback?: string): string {
  const labels: Record<string, string> = {
    administrator: messages.users.administrator,
    editor: messages.users.editor,
    author: messages.users.author,
    contributor: messages.users.contributor,
    subscriber: messages.users.subscriber,
  };
  return labels[slug] ?? fallback ?? slug;
}
