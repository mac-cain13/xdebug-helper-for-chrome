(function () {

    // Timeout value for disable-popup message.
    let disablePopupTimeout;

    function save_options() {
        // Build the settings object from the current form values.
        var options = {
            xdebugIdeKey: document.getElementById("idekey").value,
            xdebugTraceTrigger: document.getElementById("tracetrigger").value,
            xdebugProfileTrigger: document.getElementById("profiletrigger").value,
            xdebugDisablePopup: document.getElementById('disable-popup').checked ? '1' : '0'
        };
        // Save settings using chrome.storage.local.set.
        chrome.storage.local.set(options, function() {
            console.log("Options saved.");
        });
    }

    function restore_options() {
        // Retrieve stored settings.
        chrome.storage.local.get(
            ["xdebugIdeKey", "xdebugTraceTrigger", "xdebugProfileTrigger", "xdebugDisablePopup"],
            function(data) {
                var idekey = data.xdebugIdeKey || "XDEBUG_ECLIPSE";

                if (idekey === "XDEBUG_ECLIPSE" || idekey === "netbeans-xdebug" ||
                    idekey === "macgdbp" || idekey === "PHPSTORM") {
                    $("#ide").val(idekey);
                    $("#idekey").prop('disabled', true);
                } else {
                    $("#ide").val("null");
                    $("#idekey").prop('disabled', false);
                }
                $('#idekey').val(idekey);

                // Restore Trace Trigger.
                var traceTrigger = data.xdebugTraceTrigger;
                $("#tracetrigger").val((traceTrigger !== undefined && traceTrigger !== null) ? traceTrigger : "");

                // Restore Profile Trigger.
                var profileTrigger = data.xdebugProfileTrigger;
                $("#profiletrigger").val((profileTrigger !== undefined && profileTrigger !== null) ? profileTrigger : "");

                // Restore Disable Popup checkbox state.
                document.getElementById('disable-popup').checked = (data.xdebugDisablePopup === '1');
            }
        );
    }

    $(function() {
        // Handler for the IDE selection.
        $("#ide").change(function () {
            if ($("#ide").val() != "null") {
                $("#idekey").prop('disabled', true);
                $("#idekey").val($("#ide").val());
                save_options();
            } else {
                $("#idekey").prop('disabled', false);
            }
        });

        $("#idekey").change(save_options);

        // Persist Disable Popup on change event.
        $('#disable-popup').change(disablePopupChanged);

        $('.save-button').click(save_options);

        restore_options();
    });

    /**
     * Handler for when the Disable Popup checkbox changes.
     */
    function disablePopupChanged() {
        const $disablePopupSaved = $('.disable-popup-saved');
        $disablePopupSaved.addClass('show');

        clearTimeout(disablePopupTimeout);
        disablePopupTimeout = setTimeout(() => $disablePopupSaved.removeClass('show'), 2000);

        // Persist the new setting.
        save_options();

        // Reload the extension; in MV3, background pages are service workers.
        chrome.runtime.reload();
    }

})();
