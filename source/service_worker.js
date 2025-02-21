function getSettings(callback) {
	chrome.storage.local.get(
	  ["xdebugIdeKey", "xdebugTraceTrigger", "xdebugProfileTrigger", "xdebugDisablePopup"],
	  function(data) {
		callback({
		  ideKey: data.xdebugIdeKey || "XDEBUG_ECLIPSE",
		  traceTrigger: data.xdebugTraceTrigger || "XDEBUG_ECLIPSE",
		  profileTrigger: data.xdebugProfileTrigger || "XDEBUG_ECLIPSE",
		  disablePopup: data.xdebugDisablePopup || "0"
		});
	  }
	);
}

chrome.tabs.onUpdated.addListener(function(tabId, changeInfo, tab)
{
	// We only react on a complete load of a http(s) page,
	//  only then we're sure the content.js is loaded.
	if (changeInfo.status !== "complete" || tab.url.indexOf("http") !== 0)
	{
		return;
	}

	// Asynchronously retrieve settings from chrome.storage.local
	getSettings(function(settings) {
		var ideKey = settings.ideKey,
			traceTrigger = settings.traceTrigger,
			profileTrigger = settings.profileTrigger;
	
		chrome.tabs.sendMessage(
		  tabId,
		  {
			cmd: "getStatus",
			idekey: ideKey,
			traceTrigger: traceTrigger,
			profileTrigger: profileTrigger
		  },
		  function(response) {
			if (chrome.runtime.lastError) {
			  console.log("Error: ", chrome.runtime.lastError);
			  return;
			}
			updateIcon(response.status, tabId);
		  }
		);
	});
});

chrome.commands.onCommand.addListener(function(command) {
	if (command === "toggle_debug_action") {
	  // Use getSettings to retrieve stored values.
	  getSettings(function(settings) {
		chrome.tabs.query({ active: true, windowId: chrome.windows.WINDOW_ID_CURRENT }, function(tabs) {
		  if (tabs.length === 0) {
			return;
		  }
		  chrome.tabs.sendMessage(
			tabs[0].id,
			{
			  cmd: "getStatus",
			  idekey: settings.ideKey,
			  traceTrigger: settings.traceTrigger,
			  profileTrigger: settings.profileTrigger
			},
			function(response) {
			  if (chrome.runtime.lastError) {
				console.log("Error: ", chrome.runtime.lastError);
				return;
			  }
			  // Pass disablePopup to getNewStatus.
			  const newStatus = getNewStatus(response.status, settings.disablePopup);
			  chrome.tabs.sendMessage(
				tabs[0].id,
				{
				  cmd: "setStatus",
				  status: newStatus,
				  idekey: settings.ideKey,
				  traceTrigger: settings.traceTrigger,
				  profileTrigger: settings.profileTrigger
				},
				function(response) {
				  if (chrome.runtime.lastError) {
					console.log("Error: ", chrome.runtime.lastError);
					return;
				  }
				  updateIcon(response.status, tabs[0].id);
				}
			  );
			}
		  );
		});
	  });
	}
});

// Will not be called, if popup is disabled, so not needed to wrap this in a if statement
chrome.action.onClicked.addListener((tab) => {
	getSettings(function(settings) {
	  chrome.tabs.sendMessage(
		tab.id,
		{
		  cmd: "getStatus",
		  idekey: settings.ideKey,
		  traceTrigger: settings.traceTrigger,
		  profileTrigger: settings.profileTrigger
		},
		function(response) {
		  if (chrome.runtime.lastError) {
			console.log("Error: ", chrome.runtime.lastError);
			return;
		  }
		  const newStatus = getNewStatus(response.status, settings.disablePopup);
		  chrome.tabs.sendMessage(
			tab.id,
			{
			  cmd: "setStatus",
			  status: newStatus,
			  idekey: settings.ideKey,
			  traceTrigger: settings.traceTrigger,
			  profileTrigger: settings.profileTrigger
			},
			function(response) {
			  if (chrome.runtime.lastError) {
				console.log("Error: ", chrome.runtime.lastError);
				return;
			  }
			  updateIcon(response.status, tab.id);
			}
		  );
		}
	  );
	});
});

chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
    if (message.cmd === "updateIcon") {
        updateIcon(message.status, message.tabId);
    }
});

/**
 * Get new status by current status.
 *
 * @param {number} status - Current status from sendMessage() cmd: 'getStatus'.
 * @param {string} disablePopup - The disablePopup flag from settings.
 * @returns {number}
 */
function getNewStatus(status, disablePopup) {
	// Reset status when popup is disabled and trace or profile is selected.
	if (disablePopup === '1' && ((status === 2) || (status === 3))) {
	  return 0;
	}
	return (status === 1) ? 0 : 1;
}

function updateIcon(status, tabId) {
	// Retrieve settings before updating the icon.
	getSettings(function(settings) {
	  if (settings.disablePopup === '1' && ((status === 2) || (status === 3))) {
		status = 0;
	  }
  
	  let image = "images/bug-gray.png";
	  let title = (settings.disablePopup === '1')
		? 'Debugging disabled'
		: 'Debugging, profiling & tracing disabled';
  
	  if (status === 1) {
		title = "Debugging enabled";
		image = "images/bug.png";
	  } else if (status === 2) {
		title = "Profiling enabled";
		image = "images/clock.png";
	  } else if (status === 3) {
		title = "Tracing enabled";
		image = "images/script.png";
	  }
  
	  // Update title and icon using chrome.action instead of chrome.browserAction.
	  chrome.action.setTitle({
		tabId: tabId,
		title: title
	  });
	  chrome.action.setIcon({
		tabId: tabId,
		path: image
	  });
	});
}

/**
 * @deprecated
 * @todo to remove silver
 */
function isValueInArray(arr, val) {
    for (let i = 0; i < arr.length; i++) {
        var re = new RegExp(arr[i], "gi");
        if (re.test(val)) {
            return true;
        }
    }
    return false;
}

getSettings(function(settings) {
	if (settings.disablePopup === '1') {
	  chrome.action.setPopup({
		popup: ''
	  });
	} else {
	  chrome.action.setPopup({
		popup: 'popup.html'
	  });
	}
});
