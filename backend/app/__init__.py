# App package
import platform
import collections

# Mock platform functions to prevent WMI lookup hang on Windows
UnameResult = collections.namedtuple('uname_result', ['system', 'node', 'release', 'version', 'machine', 'processor'])
mock_uname_val = UnameResult('Windows', 'DESKTOP', '10', '10.0.22631', 'AMD64', 'Intel64 Family 6 Model 158 Stepping 9, GenuineIntel')

platform._uname_cache = mock_uname_val
platform.uname = lambda: mock_uname_val
platform.uname_result = UnameResult
platform.win32_ver = lambda release='', version='', csd='', ptype='': ('10', '10.0.22631', '', 'Multiprocessor Free')
