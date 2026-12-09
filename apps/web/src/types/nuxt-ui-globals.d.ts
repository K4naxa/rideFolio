/* eslint-disable */
// @ts-nocheck
// oxlint-disable
//
// Pre-declares every @nuxt/ui component on Vue's GlobalComponents interface so
// IDE template type-checking knows about them immediately, instead of waiting
// for unplugin-vue-components to pick them up after first use.
//
// Runtime imports are still driven by @nuxt/ui's Vite plugin, so this file has
// zero effect on bundle size or tree-shaking — it is types-only.
//
// Regenerate after upgrading @nuxt/ui:
//   ls node_modules/.pnpm/@nuxt+ui@*/node_modules/@nuxt/ui/dist/runtime/components/ \
//     | grep -E '\.vue$' | sed 's/\.vue$//'
// then refresh the entries below.

export {};

declare module "vue" {
  interface GlobalComponents {
    UAccordion: (typeof import("@nuxt/ui/components/Accordion.vue"))["default"];
    UAlert: (typeof import("@nuxt/ui/components/Alert.vue"))["default"];
    UApp: (typeof import("@nuxt/ui/components/App.vue"))["default"];
    UAuthForm: (typeof import("@nuxt/ui/components/AuthForm.vue"))["default"];
    UAvatar: (typeof import("@nuxt/ui/components/Avatar.vue"))["default"];
    UAvatarGroup: (typeof import("@nuxt/ui/components/AvatarGroup.vue"))["default"];
    UBadge: (typeof import("@nuxt/ui/components/Badge.vue"))["default"];
    UBanner: (typeof import("@nuxt/ui/components/Banner.vue"))["default"];
    UBlogPost: (typeof import("@nuxt/ui/components/BlogPost.vue"))["default"];
    UBlogPosts: (typeof import("@nuxt/ui/components/BlogPosts.vue"))["default"];
    UBreadcrumb: (typeof import("@nuxt/ui/components/Breadcrumb.vue"))["default"];
    UButton: (typeof import("@nuxt/ui/components/Button.vue"))["default"];
    UCalendar: (typeof import("@nuxt/ui/components/Calendar.vue"))["default"];
    UCard: (typeof import("@nuxt/ui/components/Card.vue"))["default"];
    UCarousel: (typeof import("@nuxt/ui/components/Carousel.vue"))["default"];
    UChangelogVersion: (typeof import("@nuxt/ui/components/ChangelogVersion.vue"))["default"];
    UChangelogVersions: (typeof import("@nuxt/ui/components/ChangelogVersions.vue"))["default"];
    UChatMessage: (typeof import("@nuxt/ui/components/ChatMessage.vue"))["default"];
    UChatMessages: (typeof import("@nuxt/ui/components/ChatMessages.vue"))["default"];
    UChatPalette: (typeof import("@nuxt/ui/components/ChatPalette.vue"))["default"];
    UChatPrompt: (typeof import("@nuxt/ui/components/ChatPrompt.vue"))["default"];
    UChatPromptSubmit: (typeof import("@nuxt/ui/components/ChatPromptSubmit.vue"))["default"];
    UChatReasoning: (typeof import("@nuxt/ui/components/ChatReasoning.vue"))["default"];
    UChatShimmer: (typeof import("@nuxt/ui/components/ChatShimmer.vue"))["default"];
    UChatTool: (typeof import("@nuxt/ui/components/ChatTool.vue"))["default"];
    UCheckbox: (typeof import("@nuxt/ui/components/Checkbox.vue"))["default"];
    UCheckboxGroup: (typeof import("@nuxt/ui/components/CheckboxGroup.vue"))["default"];
    UChip: (typeof import("@nuxt/ui/components/Chip.vue"))["default"];
    UCollapsible: (typeof import("@nuxt/ui/components/Collapsible.vue"))["default"];
    UColorPicker: (typeof import("@nuxt/ui/components/ColorPicker.vue"))["default"];
    UCommandPalette: (typeof import("@nuxt/ui/components/CommandPalette.vue"))["default"];
    UContainer: (typeof import("@nuxt/ui/components/Container.vue"))["default"];
    UContextMenu: (typeof import("@nuxt/ui/components/ContextMenu.vue"))["default"];
    UContextMenuContent: (typeof import("@nuxt/ui/components/ContextMenuContent.vue"))["default"];
    UDashboardGroup: (typeof import("@nuxt/ui/components/DashboardGroup.vue"))["default"];
    UDashboardNavbar: (typeof import("@nuxt/ui/components/DashboardNavbar.vue"))["default"];
    UDashboardPanel: (typeof import("@nuxt/ui/components/DashboardPanel.vue"))["default"];
    UDashboardResizeHandle: (typeof import("@nuxt/ui/components/DashboardResizeHandle.vue"))["default"];
    UDashboardSearch: (typeof import("@nuxt/ui/components/DashboardSearch.vue"))["default"];
    UDashboardSearchButton: (typeof import("@nuxt/ui/components/DashboardSearchButton.vue"))["default"];
    UDashboardSidebar: (typeof import("@nuxt/ui/components/DashboardSidebar.vue"))["default"];
    UDashboardSidebarCollapse: (typeof import("@nuxt/ui/components/DashboardSidebarCollapse.vue"))["default"];
    UDashboardSidebarToggle: (typeof import("@nuxt/ui/components/DashboardSidebarToggle.vue"))["default"];
    UDashboardToolbar: (typeof import("@nuxt/ui/components/DashboardToolbar.vue"))["default"];
    UDrawer: (typeof import("@nuxt/ui/components/Drawer.vue"))["default"];
    UDropdownMenu: (typeof import("@nuxt/ui/components/DropdownMenu.vue"))["default"];
    UDropdownMenuContent: (typeof import("@nuxt/ui/components/DropdownMenuContent.vue"))["default"];
    UEditor: (typeof import("@nuxt/ui/components/Editor.vue"))["default"];
    UEditorDragHandle: (typeof import("@nuxt/ui/components/EditorDragHandle.vue"))["default"];
    UEditorEmojiMenu: (typeof import("@nuxt/ui/components/EditorEmojiMenu.vue"))["default"];
    UEditorMentionMenu: (typeof import("@nuxt/ui/components/EditorMentionMenu.vue"))["default"];
    UEditorSuggestionMenu: (typeof import("@nuxt/ui/components/EditorSuggestionMenu.vue"))["default"];
    UEditorToolbar: (typeof import("@nuxt/ui/components/EditorToolbar.vue"))["default"];
    UEmpty: (typeof import("@nuxt/ui/components/Empty.vue"))["default"];
    UError: (typeof import("@nuxt/ui/components/Error.vue"))["default"];
    UFieldGroup: (typeof import("@nuxt/ui/components/FieldGroup.vue"))["default"];
    UFileUpload: (typeof import("@nuxt/ui/components/FileUpload.vue"))["default"];
    UFooter: (typeof import("@nuxt/ui/components/Footer.vue"))["default"];
    UFooterColumns: (typeof import("@nuxt/ui/components/FooterColumns.vue"))["default"];
    UForm: (typeof import("@nuxt/ui/components/Form.vue"))["default"];
    UFormField: (typeof import("@nuxt/ui/components/FormField.vue"))["default"];
    UHeader: (typeof import("@nuxt/ui/components/Header.vue"))["default"];
    UIcon: (typeof import("@nuxt/ui/components/Icon.vue"))["default"];
    UInput: (typeof import("@nuxt/ui/components/Input.vue"))["default"];
    UInputDate: (typeof import("@nuxt/ui/components/InputDate.vue"))["default"];
    UInputMenu: (typeof import("@nuxt/ui/components/InputMenu.vue"))["default"];
    UInputNumber: (typeof import("@nuxt/ui/components/InputNumber.vue"))["default"];
    UInputTags: (typeof import("@nuxt/ui/components/InputTags.vue"))["default"];
    UInputTime: (typeof import("@nuxt/ui/components/InputTime.vue"))["default"];
    UKbd: (typeof import("@nuxt/ui/components/Kbd.vue"))["default"];
    ULink: (typeof import("@nuxt/ui/components/Link.vue"))["default"];
    ULinkBase: (typeof import("@nuxt/ui/components/LinkBase.vue"))["default"];
    UMain: (typeof import("@nuxt/ui/components/Main.vue"))["default"];
    UMarquee: (typeof import("@nuxt/ui/components/Marquee.vue"))["default"];
    UModal: (typeof import("@nuxt/ui/components/Modal.vue"))["default"];
    UNavigationMenu: (typeof import("@nuxt/ui/components/NavigationMenu.vue"))["default"];
    UOverlayProvider: (typeof import("@nuxt/ui/components/OverlayProvider.vue"))["default"];
    UPage: (typeof import("@nuxt/ui/components/Page.vue"))["default"];
    UPageAnchors: (typeof import("@nuxt/ui/components/PageAnchors.vue"))["default"];
    UPageAside: (typeof import("@nuxt/ui/components/PageAside.vue"))["default"];
    UPageBody: (typeof import("@nuxt/ui/components/PageBody.vue"))["default"];
    UPageCTA: (typeof import("@nuxt/ui/components/PageCTA.vue"))["default"];
    UPageCard: (typeof import("@nuxt/ui/components/PageCard.vue"))["default"];
    UPageColumns: (typeof import("@nuxt/ui/components/PageColumns.vue"))["default"];
    UPageFeature: (typeof import("@nuxt/ui/components/PageFeature.vue"))["default"];
    UPageGrid: (typeof import("@nuxt/ui/components/PageGrid.vue"))["default"];
    UPageHeader: (typeof import("@nuxt/ui/components/PageHeader.vue"))["default"];
    UPageHero: (typeof import("@nuxt/ui/components/PageHero.vue"))["default"];
    UPageLinks: (typeof import("@nuxt/ui/components/PageLinks.vue"))["default"];
    UPageList: (typeof import("@nuxt/ui/components/PageList.vue"))["default"];
    UPageLogos: (typeof import("@nuxt/ui/components/PageLogos.vue"))["default"];
    UPageSection: (typeof import("@nuxt/ui/components/PageSection.vue"))["default"];
    UPagination: (typeof import("@nuxt/ui/components/Pagination.vue"))["default"];
    UPinInput: (typeof import("@nuxt/ui/components/PinInput.vue"))["default"];
    UPopover: (typeof import("@nuxt/ui/components/Popover.vue"))["default"];
    UPricingPlan: (typeof import("@nuxt/ui/components/PricingPlan.vue"))["default"];
    UPricingPlans: (typeof import("@nuxt/ui/components/PricingPlans.vue"))["default"];
    UPricingTable: (typeof import("@nuxt/ui/components/PricingTable.vue"))["default"];
    UProgress: (typeof import("@nuxt/ui/components/Progress.vue"))["default"];
    URadioGroup: (typeof import("@nuxt/ui/components/RadioGroup.vue"))["default"];
    UScrollArea: (typeof import("@nuxt/ui/components/ScrollArea.vue"))["default"];
    USelect: (typeof import("@nuxt/ui/components/Select.vue"))["default"];
    USelectMenu: (typeof import("@nuxt/ui/components/SelectMenu.vue"))["default"];
    USeparator: (typeof import("@nuxt/ui/components/Separator.vue"))["default"];
    USidebar: (typeof import("@nuxt/ui/components/Sidebar.vue"))["default"];
    USkeleton: (typeof import("@nuxt/ui/components/Skeleton.vue"))["default"];
    USlideover: (typeof import("@nuxt/ui/components/Slideover.vue"))["default"];
    USlider: (typeof import("@nuxt/ui/components/Slider.vue"))["default"];
    UStepper: (typeof import("@nuxt/ui/components/Stepper.vue"))["default"];
    USwitch: (typeof import("@nuxt/ui/components/Switch.vue"))["default"];
    UTable: (typeof import("@nuxt/ui/components/Table.vue"))["default"];
    UTabs: (typeof import("@nuxt/ui/components/Tabs.vue"))["default"];
    UTextarea: (typeof import("@nuxt/ui/components/Textarea.vue"))["default"];
    UTheme: (typeof import("@nuxt/ui/components/Theme.vue"))["default"];
    UTimeline: (typeof import("@nuxt/ui/components/Timeline.vue"))["default"];
    UToast: (typeof import("@nuxt/ui/components/Toast.vue"))["default"];
    UToaster: (typeof import("@nuxt/ui/components/Toaster.vue"))["default"];
    UTooltip: (typeof import("@nuxt/ui/components/Tooltip.vue"))["default"];
    UTree: (typeof import("@nuxt/ui/components/Tree.vue"))["default"];
    UUser: (typeof import("@nuxt/ui/components/User.vue"))["default"];
  }
}
