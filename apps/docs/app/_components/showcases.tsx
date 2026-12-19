"use client";

import type { ComponentType } from "react";
import { AccordionShowcase } from "~/app/_components/accordion-showcase";
import { AddressAutocompleteShowcase } from "~/app/_components/address-autocomplete-showcase";
import { AlertDialogShowcase } from "~/app/_components/alert-dialog-showcase";
import { AlertShowcase } from "~/app/_components/alert-showcase";
import { AnnouncementBannerShowcase } from "~/app/_components/announcement-banner-showcase";
import { ArtifactPanelShowcase } from "~/app/_components/artifact-panel-showcase";
import { AspectRatioShowcase } from "~/app/_components/aspect-ratio-showcase";
import { AudioPlayerShowcase } from "~/app/_components/audio-player-showcase";
import { AuroraBackgroundShowcase } from "~/app/_components/aurora-background-showcase";
import { AvatarShowcase } from "~/app/_components/avatar-showcase";
import { BadgeShowcase } from "~/app/_components/badge-showcase";
import { BarListShowcase } from "~/app/_components/bar-list-showcase";
import { BentoGridShowcase } from "~/app/_components/bento-grid-showcase";
import { BreadcrumbShowcase } from "~/app/_components/breadcrumb-showcase";
import { BubbleShowcase } from "~/app/_components/bubble-showcase";
import { ButtonGroupShowcase } from "~/app/_components/button-group-showcase";
import { ButtonShowcase } from "~/app/_components/button-showcase";
import { CalendarShowcase } from "~/app/_components/calendar-showcase";
import { CardShowcase } from "~/app/_components/card-showcase";
import { CarouselShowcase } from "~/app/_components/carousel-showcase";
import { CartDrawerShowcase } from "~/app/_components/cart-drawer-showcase";
import { ChartShowcase } from "~/app/_components/chart-showcase";
import { ChatThreadShowcase } from "~/app/_components/chat-thread-showcase";
import { CheckboxShowcase } from "~/app/_components/checkbox-showcase";
import { CodeBlockShowcase } from "~/app/_components/code-block-showcase";
import { CollapsibleShowcase } from "~/app/_components/collapsible-showcase";
import { ColorPickerShowcase } from "~/app/_components/color-picker-showcase";
import { ComboboxShowcase } from "~/app/_components/combobox-showcase";
import { CommandShowcase } from "~/app/_components/command-showcase";
import { CommentThreadShowcase } from "~/app/_components/comment-thread-showcase";
import { CompareShowcase } from "~/app/_components/compare-showcase";
import { ConfettiShowcase } from "~/app/_components/confetti-showcase";
import { ContextMenuShowcase } from "~/app/_components/context-menu-showcase";
import { CookieConsentShowcase } from "~/app/_components/cookie-consent-showcase";
import { CopyButtonShowcase } from "~/app/_components/copy-button-showcase";
import { CountdownShowcase } from "~/app/_components/countdown-showcase";
import { CurrencyInputShowcase } from "~/app/_components/currency-input-showcase";
import { DataTableShowcase } from "~/app/_components/data-table-showcase";
import { DatePickerShowcase } from "~/app/_components/date-picker-showcase";
import { DialogShowcase } from "~/app/_components/dialog-showcase";
import { DiffViewerShowcase } from "~/app/_components/diff-viewer-showcase";
import { DockShowcase } from "~/app/_components/dock-showcase";
import { DrawerShowcase } from "~/app/_components/drawer-showcase";
import { DropdownMenuShowcase } from "~/app/_components/dropdown-menu-showcase";
import { EmojiPickerShowcase } from "~/app/_components/emoji-picker-showcase";
import { EmptyShowcase } from "~/app/_components/empty-showcase";
import { EventCalendarShowcase } from "~/app/_components/event-calendar-showcase";
import { FaderShowcase } from "~/app/_components/fader-showcase";
import { FeedbackWidgetShowcase } from "~/app/_components/feedback-widget-showcase";
import { FileUploadShowcase } from "~/app/_components/file-upload-showcase";
import { FilterBarShowcase } from "~/app/_components/filter-bar-showcase";
import { FormShowcase } from "~/app/_components/form-showcase";
import { FunnelShowcase } from "~/app/_components/funnel-showcase";
import { GanttShowcase } from "~/app/_components/gantt-showcase";
import { GaugeShowcase } from "~/app/_components/gauge-showcase";
import { GridBackgroundShowcase } from "~/app/_components/grid-background-showcase";
import { HeatmapShowcase } from "~/app/_components/heatmap-showcase";
import { HoldButtonShowcase } from "~/app/_components/hold-button-showcase";
import { HoverCardShowcase } from "~/app/_components/hover-card-showcase";
import { ImageCropperShowcase } from "~/app/_components/image-cropper-showcase";
import { ImageHotspotsShowcase } from "~/app/_components/image-hotspots-showcase";
import { InlineEditShowcase } from "~/app/_components/inline-edit-showcase";
import { InputGroupShowcase } from "~/app/_components/input-group-showcase";
import { InputShowcase } from "~/app/_components/input-showcase";
import { ItemShowcase } from "~/app/_components/item-showcase";
import { JsonViewerShowcase } from "~/app/_components/json-viewer-showcase";
import { KanbanShowcase } from "~/app/_components/kanban-showcase";
import { KbdShowcase } from "~/app/_components/kbd-showcase";
import { KnobShowcase } from "~/app/_components/knob-showcase";
import { LabelShowcase } from "~/app/_components/label-showcase";
import { LightboxShowcase } from "~/app/_components/lightbox-showcase";
import { ListShowcase } from "~/app/_components/list-showcase";
import { LogViewerShowcase } from "~/app/_components/log-viewer-showcase";
import { LogoCloudShowcase } from "~/app/_components/logo-cloud-showcase";
import { MagneticButtonShowcase } from "~/app/_components/magnetic-button-showcase";
import { MapShowcase } from "~/app/_components/map-showcase";
import { MarqueeShowcase } from "~/app/_components/marquee-showcase";
import { MaskedInputShowcase } from "~/app/_components/masked-input-showcase";
import { MasonryGalleryShowcase } from "~/app/_components/masonry-gallery-showcase";
import { MentionInputShowcase } from "~/app/_components/mention-input-showcase";
import { MenubarShowcase } from "~/app/_components/menubar-showcase";
import { ModelSelectorShowcase } from "~/app/_components/model-selector-showcase";
import { MorphingDialogShowcase } from "~/app/_components/morphing-dialog-showcase";
import { MultiSelectShowcase } from "~/app/_components/multi-select-showcase";
import { NavigationMenuShowcase } from "~/app/_components/navigation-menu-showcase";
import { NodeEditorShowcase } from "~/app/_components/node-editor-showcase";
import { NotificationCenterShowcase } from "~/app/_components/notification-center-showcase";
import { NumberInputShowcase } from "~/app/_components/number-input-showcase";
import { NumberTickerShowcase } from "~/app/_components/number-ticker-showcase";
import { OnboardingChecklistShowcase } from "~/app/_components/onboarding-checklist-showcase";
import { OTPInputShowcase } from "~/app/_components/otp-input-showcase";
import { PageHeaderShowcase } from "~/app/_components/page-header-showcase";
import { PaginationShowcase } from "~/app/_components/pagination-showcase";
import { PasswordStrengthShowcase } from "~/app/_components/password-strength-showcase";
import { PhoneInputShowcase } from "~/app/_components/phone-input-showcase";
import { PlanLimitsShowcase } from "~/app/_components/plan-limits-showcase";
import { PopoverShowcase } from "~/app/_components/popover-showcase";
import { PresenceShowcase } from "~/app/_components/presence-showcase";
import { PricingTableShowcase } from "~/app/_components/pricing-table-showcase";
import { ProgressShowcase } from "~/app/_components/progress-showcase";
import { PromptInputShowcase } from "~/app/_components/prompt-input-showcase";
import { QRCodeShowcase } from "~/app/_components/qr-code-showcase";
import { QueryBuilderShowcase } from "~/app/_components/query-builder-showcase";
import { RadioGroupShowcase } from "~/app/_components/radio-group-showcase";
import { RatingShowcase } from "~/app/_components/rating-showcase";
import { ReactionsShowcase } from "~/app/_components/reactions-showcase";
import { RecapShowcase } from "~/app/_components/recap-showcase";
import { ResizableShowcase } from "~/app/_components/resizable-showcase";
import { RichTextEditorShowcase } from "~/app/_components/rich-text-editor-showcase";
import { ScrollAreaShowcase } from "~/app/_components/scroll-area-showcase";
import { ScrollRevealShowcase } from "~/app/_components/scroll-reveal-showcase";
import { SegmentedBarShowcase } from "~/app/_components/segmented-bar-showcase";
import { SelectShowcase } from "~/app/_components/select-showcase";
import { SeparatorShowcase } from "~/app/_components/separator-showcase";
import { SettingsLayoutShowcase } from "~/app/_components/settings-layout-showcase";
import { ShareDialogShowcase } from "~/app/_components/share-dialog-showcase";
import { SheetShowcase } from "~/app/_components/sheet-showcase";
import { SidebarShowcase } from "~/app/_components/sidebar-showcase";
import { SignInFormShowcase } from "~/app/_components/sign-in-form-showcase";
import { SignaturePadShowcase } from "~/app/_components/signature-pad-showcase";
import { SkeletonShowcase } from "~/app/_components/skeleton-showcase";
import { SliderShowcase } from "~/app/_components/slider-showcase";
import { SortableListShowcase } from "~/app/_components/sortable-list-showcase";
import { SourceCardsShowcase } from "~/app/_components/source-cards-showcase";
import { SparklineShowcase } from "~/app/_components/sparkline-showcase";
import { SpeedDialShowcase } from "~/app/_components/speed-dial-showcase";
import { SpinnerShowcase } from "~/app/_components/spinner-showcase";
import { SpreadsheetShowcase } from "~/app/_components/spreadsheet-showcase";
import { StatShowcase } from "~/app/_components/stat-showcase";
import { StepSequencerShowcase } from "~/app/_components/step-sequencer-showcase";
import { StepperShowcase } from "~/app/_components/stepper-showcase";
import { SwitchShowcase } from "~/app/_components/switch-showcase";
import { TableShowcase } from "~/app/_components/table-showcase";
import { TabsShowcase } from "~/app/_components/tabs-showcase";
import { TagInputShowcase } from "~/app/_components/tag-input-showcase";
import { TestimonialsShowcase } from "~/app/_components/testimonials-showcase";
import { TextEffectShowcase } from "~/app/_components/text-effect-showcase";
import { TextareaShowcase } from "~/app/_components/textarea-showcase";
import { TimePickerShowcase } from "~/app/_components/time-picker-showcase";
import { TimelineShowcase } from "~/app/_components/timeline-showcase";
import { ToastShowcase } from "~/app/_components/toast-showcase";
import { ToggleShowcase } from "~/app/_components/toggle-showcase";
import { TokenUsageShowcase } from "~/app/_components/token-usage-showcase";
import { TooltipShowcase } from "~/app/_components/tooltip-showcase";
import { TourShowcase } from "~/app/_components/tour-showcase";
import { TraceShowcase } from "~/app/_components/trace-showcase";
import { TreeViewShowcase } from "~/app/_components/tree-view-showcase";
import { TreemapShowcase } from "~/app/_components/treemap-showcase";
import { VideoPlayerShowcase } from "~/app/_components/video-player-showcase";
import { VirtualListShowcase } from "~/app/_components/virtual-list-showcase";
import { VoiceInputShowcase } from "~/app/_components/voice-input-showcase";

/** Each component page's showcase, by slug. */
const showcases: Record<string, ComponentType> = {
  accordion: AccordionShowcase,
  "address-autocomplete": AddressAutocompleteShowcase,
  alert: AlertShowcase,
  "alert-dialog": AlertDialogShowcase,
  "announcement-banner": AnnouncementBannerShowcase,
  "artifact-panel": ArtifactPanelShowcase,
  "aspect-ratio": AspectRatioShowcase,
  "audio-player": AudioPlayerShowcase,
  "aurora-background": AuroraBackgroundShowcase,
  avatar: AvatarShowcase,
  badge: BadgeShowcase,
  "bar-list": BarListShowcase,
  breadcrumb: BreadcrumbShowcase,
  bubble: BubbleShowcase,
  button: ButtonShowcase,
  "button-group": ButtonGroupShowcase,
  calendar: CalendarShowcase,
  card: CardShowcase,
  carousel: CarouselShowcase,
  "cart-drawer": CartDrawerShowcase,
  chart: ChartShowcase,
  "chat-thread": ChatThreadShowcase,
  checkbox: CheckboxShowcase,
  "code-block": CodeBlockShowcase,
  collapsible: CollapsibleShowcase,
  "color-picker": ColorPickerShowcase,
  combobox: ComboboxShowcase,
  command: CommandShowcase,
  "comment-thread": CommentThreadShowcase,
  compare: CompareShowcase,
  confetti: ConfettiShowcase,
  "context-menu": ContextMenuShowcase,
  "currency-input": CurrencyInputShowcase,
  "data-table": DataTableShowcase,
  "date-picker": DatePickerShowcase,
  dialog: DialogShowcase,
  "diff-viewer": DiffViewerShowcase,
  dock: DockShowcase,
  drawer: DrawerShowcase,
  "dropdown-menu": DropdownMenuShowcase,
  empty: EmptyShowcase,
  "event-calendar": EventCalendarShowcase,
  "feedback-widget": FeedbackWidgetShowcase,
  "file-upload": FileUploadShowcase,
  "filter-bar": FilterBarShowcase,
  "copy-button": CopyButtonShowcase,
  "emoji-picker": EmojiPickerShowcase,
  "grid-background": GridBackgroundShowcase,
  "image-cropper": ImageCropperShowcase,
  "magnetic-button": MagneticButtonShowcase,
  "node-editor": NodeEditorShowcase,
  "onboarding-checklist": OnboardingChecklistShowcase,
  "page-header": PageHeaderShowcase,
  presence: PresenceShowcase,
  "pricing-table": PricingTableShowcase,
  "qr-code": QRCodeShowcase,
  "cookie-consent": CookieConsentShowcase,
  "plan-limits": PlanLimitsShowcase,
  "sign-in-form": SignInFormShowcase,
  "bento-grid": BentoGridShowcase,
  "logo-cloud": LogoCloudShowcase,
  testimonials: TestimonialsShowcase,
  countdown: CountdownShowcase,
  "masonry-gallery": MasonryGalleryShowcase,
  map: MapShowcase,
  "image-hotspots": ImageHotspotsShowcase,
  "query-builder": QueryBuilderShowcase,
  reactions: ReactionsShowcase,
  recap: RecapShowcase,
  form: FormShowcase,
  fader: FaderShowcase,
  funnel: FunnelShowcase,
  gantt: GanttShowcase,
  gauge: GaugeShowcase,
  heatmap: HeatmapShowcase,
  "hold-button": HoldButtonShowcase,
  "hover-card": HoverCardShowcase,
  "inline-edit": InlineEditShowcase,
  input: InputShowcase,
  "input-group": InputGroupShowcase,
  item: ItemShowcase,
  "json-viewer": JsonViewerShowcase,
  kanban: KanbanShowcase,
  kbd: KbdShowcase,
  knob: KnobShowcase,
  label: LabelShowcase,
  lightbox: LightboxShowcase,
  list: ListShowcase,
  "log-viewer": LogViewerShowcase,
  marquee: MarqueeShowcase,
  "masked-input": MaskedInputShowcase,
  "mention-input": MentionInputShowcase,
  menubar: MenubarShowcase,
  "model-selector": ModelSelectorShowcase,
  "morphing-dialog": MorphingDialogShowcase,
  "multi-select": MultiSelectShowcase,
  "navigation-menu": NavigationMenuShowcase,
  "notification-center": NotificationCenterShowcase,
  "number-input": NumberInputShowcase,
  "number-ticker": NumberTickerShowcase,
  "otp-input": OTPInputShowcase,
  pagination: PaginationShowcase,
  "password-strength": PasswordStrengthShowcase,
  "phone-input": PhoneInputShowcase,
  popover: PopoverShowcase,
  progress: ProgressShowcase,
  "prompt-input": PromptInputShowcase,
  "radio-group": RadioGroupShowcase,
  rating: RatingShowcase,
  resizable: ResizableShowcase,
  "rich-text-editor": RichTextEditorShowcase,
  "scroll-area": ScrollAreaShowcase,
  "scroll-reveal": ScrollRevealShowcase,
  "segmented-bar": SegmentedBarShowcase,
  select: SelectShowcase,
  separator: SeparatorShowcase,
  "settings-layout": SettingsLayoutShowcase,
  "share-dialog": ShareDialogShowcase,
  sheet: SheetShowcase,
  sidebar: SidebarShowcase,
  "signature-pad": SignaturePadShowcase,
  skeleton: SkeletonShowcase,
  slider: SliderShowcase,
  "sortable-list": SortableListShowcase,
  "source-cards": SourceCardsShowcase,
  sparkline: SparklineShowcase,
  "speed-dial": SpeedDialShowcase,
  spinner: SpinnerShowcase,
  spreadsheet: SpreadsheetShowcase,
  stat: StatShowcase,
  "step-sequencer": StepSequencerShowcase,
  stepper: StepperShowcase,
  switch: SwitchShowcase,
  table: TableShowcase,
  tabs: TabsShowcase,
  "tag-input": TagInputShowcase,
  "text-effect": TextEffectShowcase,
  textarea: TextareaShowcase,
  "time-picker": TimePickerShowcase,
  timeline: TimelineShowcase,
  toast: ToastShowcase,
  toggle: ToggleShowcase,
  "token-usage": TokenUsageShowcase,
  tooltip: TooltipShowcase,
  tour: TourShowcase,
  trace: TraceShowcase,
  "tree-view": TreeViewShowcase,
  treemap: TreemapShowcase,
  "video-player": VideoPlayerShowcase,
  "virtual-list": VirtualListShowcase,
  "voice-input": VoiceInputShowcase,
};

/** Renders a component page's demos. A client component, so the server page passes a slug. */
export function Showcase({ slug }: { slug: string }) {
  const Demos = showcases[slug];
  return Demos ? <Demos /> : null;
}
