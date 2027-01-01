#import <Cocoa/Cocoa.h>
#import <SafariServices/SafariServices.h>

static NSString *const extensionID = @"local.bewlycat.safari.extension";

static void showStatus(SFSafariExtensionState *state) {
    [NSApp setActivationPolicy:NSApplicationActivationPolicyRegular];
    [NSApp activateIgnoringOtherApps:YES];
    NSAlert *alert = [NSAlert new];
    alert.alertStyle = NSAlertStyleInformational;
    alert.messageText = state.enabled ? @"BewlyCat 已在 Safari 中启用" :
        (state ? @"BewlyCat 等待在 Safari 中启用" : @"暂时无法读取扩展状态");
    alert.informativeText = state.enabled
        ? @"刷新哔哩哔哩网页，在 Safari 工具栏中点 BewlyCat 图标即可调整设置。"
        : @"打开 Safari 设置，在「开发者」中勾选「允许未签名的扩展」，再到「扩展」中勾选 BewlyCat。\n\n找不到「开发者」时，请先在「高级」中勾选「显示网页开发者功能」。允许未签名扩展的设置会影响全部未签名扩展，退出 Safari 后会重置。";
    [alert addButtonWithTitle:@"打开 Safari 扩展设置"];
    [alert addButtonWithTitle:@"关闭"];
    if ([alert runModal] != NSAlertFirstButtonReturn) exit(0);
    [SFSafariApplication showPreferencesForExtensionWithIdentifier:extensionID
        completionHandler:^(NSError *openError) {
            dispatch_async(dispatch_get_main_queue(), ^{
                if (openError) {
                    NSAlert *help = [NSAlert new];
                    help.messageText = @"请从 Safari 菜单打开设置";
                    help.informativeText = @"在 Safari 中按 Command + 逗号，然后检查「开发者」和「扩展」。";
                    [help runModal];
                }
                exit(openError ? 1 : 0);
            });
        }];
}

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        [NSApplication sharedApplication];
        BOOL queryOnly = argc == 2 && !strcmp(argv[1], "--status");
        [SFSafariExtensionManager getStateOfSafariExtensionWithIdentifier:extensionID
            completionHandler:^(SFSafariExtensionState *state, NSError *error) {
                if (queryOnly) {
                    if (error) fprintf(stderr, "%s\n", error.description.UTF8String);
                    puts(state ? (state.enabled ? "enabled" : "disabled") : "unavailable");
                    exit(state.enabled ? 0 : 1);
                }
                dispatch_async(dispatch_get_main_queue(), ^{
                    showStatus(state);
                });
            }];
        [NSApp run];
    }
    return 0;
}
