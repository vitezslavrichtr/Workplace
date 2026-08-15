#!/usr/bin/env python3
"""
Unattended install: run Mixer Bridge in the background, forever, with no window.

Implemented as a per-user Scheduled Task, deliberately *not* as a Windows
service. A service runs in Session 0, which has its own audio endpoint and
cannot see the logged-in user's audio sessions at all — a service would start
happily and then report an empty mixer. A scheduled task with
`LogonType=InteractiveToken` runs inside the user's session, where the sessions
actually live, and needs no administrator rights.

The task is configured to be self-healing:
  * starts at logon (after a short delay so audio devices are up)
  * restarts on failure, repeatedly
  * a repeating trigger re-launches it if it ever vanished; MultipleInstances
    IgnoreNew means a healthy instance is never disturbed
  * no execution time limit, and it keeps running on battery
"""

import os
import shutil
import socket
import subprocess
import sys
import time

TASK_NAME = "AppVolumeMixer"
INSTALL_DIRNAME = "AppVolumeMixer"

TASK_XML = """<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.3" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo>
    <Description>Runs the App Volume Mixer bridge so the XENEON EDGE widget can control per-application volume.</Description>
    <URI>\\{task_name}</URI>
  </RegistrationInfo>
  <Triggers>
    <LogonTrigger>
      <Enabled>true</Enabled>
      <UserId>{user}</UserId>
      <Delay>PT20S</Delay>
    </LogonTrigger>
    <CalendarTrigger>
      <StartBoundary>2020-01-01T00:00:00</StartBoundary>
      <Enabled>true</Enabled>
      <ScheduleByDay>
        <DaysInterval>1</DaysInterval>
      </ScheduleByDay>
      <Repetition>
        <Interval>PT10M</Interval>
        <Duration>P1D</Duration>
        <StopAtDurationEnd>false</StopAtDurationEnd>
      </Repetition>
    </CalendarTrigger>
  </Triggers>
  <Principals>
    <Principal id="Author">
      <UserId>{user}</UserId>
      <LogonType>InteractiveToken</LogonType>
      <RunLevel>LeastPrivilege</RunLevel>
    </Principal>
  </Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <AllowHardTerminate>true</AllowHardTerminate>
    <StartWhenAvailable>true</StartWhenAvailable>
    <RunOnlyIfNetworkAvailable>false</RunOnlyIfNetworkAvailable>
    <IdleSettings>
      <StopOnIdleEnd>false</StopOnIdleEnd>
      <RestartOnIdle>false</RestartOnIdle>
    </IdleSettings>
    <AllowStartOnDemand>true</AllowStartOnDemand>
    <Enabled>true</Enabled>
    <Hidden>false</Hidden>
    <RunOnlyIfIdle>false</RunOnlyIfIdle>
    <DisallowStartOnRemoteAppSession>false</DisallowStartOnRemoteAppSession>
    <UseUnifiedSchedulingEngine>true</UseUnifiedSchedulingEngine>
    <WakeToRun>false</WakeToRun>
    <ExecutionTimeLimit>PT0S</ExecutionTimeLimit>
    <Priority>7</Priority>
    <RestartOnFailure>
      <Interval>PT1M</Interval>
      <Count>99</Count>
    </RestartOnFailure>
  </Settings>
  <Actions Context="Author">
    <Exec>
      <Command>{command}</Command>
      <Arguments>{arguments}</Arguments>
      <WorkingDirectory>{workdir}</WorkingDirectory>
    </Exec>
  </Actions>
</Task>
"""


def is_windows():
    return sys.platform == "win32"


def install_dir():
    base = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
    return os.path.join(base, INSTALL_DIRNAME)


def current_user():
    domain = os.environ.get("USERDOMAIN", "")
    user = os.environ.get("USERNAME", "")
    return ("%s\\%s" % (domain, user)) if domain else user


def pythonw_path():
    """The windowless interpreter, so no console flashes up at logon."""
    directory = os.path.dirname(sys.executable)
    candidate = os.path.join(directory, "pythonw.exe")
    if os.path.isfile(candidate):
        return candidate
    return sys.executable


def source_payload():
    """Where this program currently lives: a .pyz archive or a source folder."""
    entry = os.path.abspath(sys.argv[0]) if sys.argv and sys.argv[0] else ""
    if entry.lower().endswith(".pyz") and os.path.isfile(entry):
        return entry, "pyz"
    return os.path.dirname(os.path.abspath(__file__)), "dir"


def port_is_open(port, host="127.0.0.1", timeout=1.0):
    sock = socket.socket()
    sock.settimeout(timeout)
    try:
        sock.connect((host, port))
        return True
    except Exception:
        return False
    finally:
        sock.close()


def run(args):
    return subprocess.run(args, capture_output=True, text=True, shell=False)


def _escape(text):
    return (text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


def build_task_xml(command, arguments, workdir, user, task_name=TASK_NAME):
    return TASK_XML.format(
        task_name=_escape(task_name),
        user=_escape(user),
        command=_escape(command),
        arguments=_escape(arguments),
        workdir=_escape(workdir),
    )


def install(port=51234, verbose=True):
    def say(message):
        if verbose:
            print(message)

    if not is_windows():
        print("Automatic startup is a Windows feature; nothing to install here.")
        return 1

    target = install_dir()
    payload, kind = source_payload()

    say("Installing to %s" % target)
    os.makedirs(target, exist_ok=True)

    if kind == "pyz":
        destination = os.path.join(target, "mixer-bridge.pyz")
        if os.path.abspath(payload) != os.path.abspath(destination):
            shutil.copy2(payload, destination)
        arguments = '"%s"' % destination
    else:
        # Running from a source checkout: copy the modules next to each other.
        for name in os.listdir(payload):
            if name.endswith(".py"):
                shutil.copy2(os.path.join(payload, name), os.path.join(target, name))
        destination = os.path.join(target, "mixer_bridge.py")
        arguments = '"%s"' % destination

    # The browser extension has to live somewhere permanent too: Chrome keeps a
    # reference to the folder it was loaded from, so loading it out of a
    # Downloads folder breaks the moment that folder is cleaned up.
    if kind == "pyz":
        source_root = os.path.dirname(payload)          # folder holding the .pyz
    else:
        source_root = os.path.dirname(payload)          # repo root above bridge/
    extension_source = os.path.join(source_root, "extension")
    if os.path.isdir(extension_source):
        extension_target = os.path.join(target, "extension")
        try:
            if os.path.isdir(extension_target):
                shutil.rmtree(extension_target)
            shutil.copytree(extension_source, extension_target)
            say("Browser extension copied to %s" % extension_target)
        except Exception as exc:
            say("  (could not copy the extension: %s)" % exc)

    command = pythonw_path()
    xml = build_task_xml(command, arguments, target, current_user())

    xml_path = os.path.join(target, "task.xml")
    # schtasks is happiest with UTF-16LE + BOM, which is what it writes itself.
    with open(xml_path, "wb") as handle:
        handle.write(b"\xff\xfe" + xml.encode("utf-16-le"))

    say("Registering the background task...")
    run(["schtasks", "/End", "/TN", TASK_NAME])
    run(["schtasks", "/Delete", "/TN", TASK_NAME, "/F"])
    result = run(["schtasks", "/Create", "/TN", TASK_NAME, "/XML", xml_path, "/F"])
    if result.returncode != 0:
        print("Could not register the task:\n%s\n%s"
              % (result.stdout.strip(), result.stderr.strip()))
        return 2

    say("Starting it now...")
    run(["schtasks", "/Run", "/TN", TASK_NAME])

    for _ in range(30):
        if port_is_open(port):
            say("")
            say("Mixer Bridge is running in the background and will start")
            say("automatically every time you sign in. Nothing else to do.")
            return 0
        time.sleep(1)

    print("")
    print("The task was registered but the bridge did not answer on port %d." % port)
    print("Run the checker for details.")
    return 3


def uninstall(verbose=True):
    if not is_windows():
        print("Nothing to uninstall here.")
        return 1
    run(["schtasks", "/End", "/TN", TASK_NAME])
    result = run(["schtasks", "/Delete", "/TN", TASK_NAME, "/F"])
    target = install_dir()
    try:
        if os.path.isdir(target):
            shutil.rmtree(target)
    except Exception as exc:
        if verbose:
            print("Removed the task; could not delete %s (%s)." % (target, exc))
        return 0
    if verbose:
        if result.returncode == 0:
            print("Removed. Mixer Bridge will no longer start with Windows.")
        else:
            print("Nothing was installed.")
    return 0


def status(port=51234):
    """Report what the unattended install is doing, for the diagnostics."""
    lines = []
    if not is_windows():
        return ["automatic startup: not applicable on this platform"]

    result = run(["schtasks", "/Query", "/TN", TASK_NAME, "/FO", "LIST"])
    if result.returncode != 0:
        lines.append("background task: NOT installed")
        lines.append("  Fix: run START-HERE.bat once — it installs itself.")
    else:
        state = ""
        for line in result.stdout.splitlines():
            if line.lower().startswith("status:"):
                state = line.split(":", 1)[1].strip()
        lines.append("background task: installed (status: %s)" % (state or "unknown"))

    lines.append("bridge answering on port %d: %s"
                 % (port, "yes" if port_is_open(port) else "NO"))
    lines.append("install folder: %s" % install_dir())
    return lines
