#import <Foundation/Foundation.h>

// All extension features run in the web extension. There is no native messaging API.
@interface BewlyCatHandler : NSObject <NSExtensionRequestHandling>
@end
@implementation BewlyCatHandler
- (void)beginRequestWithExtensionContext:(NSExtensionContext *)context {
    [context completeRequestReturningItems:@[] completionHandler:nil];
}
@end
