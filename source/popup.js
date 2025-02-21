$(function() {
    // Retrieve settings from chrome.storage.local
    chrome.storage.local.get(["xdebugIdeKey", "xdebugTraceTrigger", "xdebugProfileTrigger"], function(data) {
        var ideKey = data.xdebugIdeKey || "XDEBUG_ECLIPSE";
        var traceTrigger = data.xdebugTraceTrigger || ideKey;
        var profileTrigger = data.xdebugProfileTrigger || ideKey;

        // Request the current state from the active tab
        chrome.tabs.query({ active: true, windowId: chrome.windows.WINDOW_ID_CURRENT }, function(tabs) {
            chrome.tabs.sendMessage(
                tabs[0].id,
                {
                    cmd: "getStatus",
                    idekey: ideKey,
                    traceTrigger: traceTrigger,
                    profileTrigger: profileTrigger
                },
                function(response) {
                    // Highlight the correct option based on the received status
                    $('a[data-status="' + response.status + '"]').addClass("active");
                }
            );
        });

        // Attach click handler for each option
        $("a").on("click", function(eventObject) {
            var newStatus = $(this).data("status");

            // Set the new state on the active tab
            chrome.tabs.query({ active: true, windowId: chrome.windows.WINDOW_ID_CURRENT }, function(tabs) {
                chrome.tabs.sendMessage(
                    tabs[0].id,
                    {
                        cmd: "setStatus",
                        status: newStatus,
                        idekey: ideKey,
                        traceTrigger: traceTrigger,
                        profileTrigger: profileTrigger
                    },
                    function(response) {
                        // Instead of using getBackgroundPage (not available in MV3),
                        // send a message to the background service worker to update the icon.
                        chrome.runtime.sendMessage(
                            { cmd: "updateIcon", status: response.status, tabId: tabs[0].id },
                            function() {
                                window.close();
                            }
                        );
                    }
                );
            });
        });
    });

    // Shortcuts
    key("d", function() { $("#action-debug").click(); });
    key("p", function() { $("#action-profile").click(); });
    key("t", function() { $("#action-trace").click(); });
    key("s", function() { $("#action-disable").click(); });
    key("space,enter", function() { $("a:focus").click(); });
    key("down,right", function() {
        var current = $(".action:focus");
        if (current.length === 0) {
            $(".action:first").focus();
        } else {
            current.parent().next().find("a").focus();
        }
    });
    key("up,left", function() {
        var current = $(".action:focus");
        if (current.length === 0) {
            $(".action:last").focus();
        } else {
            current.parent().prev().find("a").focus();
        }
    });

    // Prevent Chrome from automatically focusing the first option
    $("a").on("focus", function() {
        $(this).blur();
        $("a").off("focus");
    });
});
