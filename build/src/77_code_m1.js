/* ==========================================================================
   Code for Module 1: programs in MATLAB and Python
   One entry a program, keyed by a short name. Each program draws a figure
   from the section and prints the numbers the section computes, with the
   same wording in both languages, so `out` is one text for both. MATLAB uses
   no toolbox; Python uses NumPy and Matplotlib only.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. A section closes with a code page (`CODE_BANKS_M1`) that
   pages through its programs.
   verify/code_check.py runs every entry in both languages and compares what
   it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M1 = {
  'm1-code-budget': ['budget-noise', 'budget-snr', 'budget-wifi'],
  'm1-code-path':   ['path-fspl', 'path-radius', 'path-exponent'],
  'm1-code-shadow': ['shadow-edge', 'shadow-power', 'shadow-cover']
};

const CODE_M1 = {

/* -------------------------------------------------------------- 1.2 ---- */
'budget-noise': {
  title:'Thermal noise and the noise floor',
  what:'Thermal noise in a bandwidth $B$ has power $kTB$, with $k$ the Boltzmann constant and $T=290$ K the absolute temperature. The program prints $kT$ in dBm/Hz and the floor for four bandwidths, without and with a noise figure $NF=6$ dB.',
  try:'Add $B=40$ MHz to the list. Predict the floor without $NF$.',
  out:'kT = -174.0 dBm/Hz\nB =  0.2 MHz   kTB = -121.0 dBm   with NF = -115.0 dBm\nB =  1.0 MHz   kTB = -114.0 dBm   with NF = -108.0 dBm\nB = 10.0 MHz   kTB = -104.0 dBm   with NF =  -98.0 dBm\nB = 20.0 MHz   kTB = -101.0 dBm   with NF =  -95.0 dBm',
  m:`% Thermal noise kTB in dBm, then the receiver noise figure NF added on top
k = 1.381e-23;  T = 290;             % Boltzmann constant (J/K), temperature (K)
N0 = 10*log10(k*T/1e-3);             % noise density (dBm/Hz)
NF = 6;                              % receiver noise figure (dB)
fprintf('kT = %.1f dBm/Hz\\n', N0)
for B = [0.2e6 1e6 10e6 20e6]        % bandwidths (Hz)
    N = N0 + 10*log10(B);            % thermal noise floor (dBm)
    fprintf('B = %4.1f MHz   kTB = %6.1f dBm   with NF = %6.1f dBm\\n', B/1e6, N, N + NF)
end

B = logspace(4, 8, 200);             % 10 kHz to 100 MHz
semilogx(B, N0 + 10*log10(B), B, N0 + 10*log10(B) + NF, 'LineWidth', 1.5)
legend('thermal', sprintf('NF = %g dB', NF)), grid on
xlabel('B (Hz)'), ylabel('N (dBm)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Thermal noise kTB in dBm, then the receiver noise figure NF added on top
k, T = 1.381e-23, 290                # Boltzmann constant (J/K), temperature (K)
N0 = 10*np.log10(k*T/1e-3)           # noise density (dBm/Hz)
NF = 6                               # receiver noise figure (dB)
print(f'kT = {N0:.1f} dBm/Hz')
for B in [0.2e6, 1e6, 10e6, 20e6]:   # bandwidths (Hz)
    N = N0 + 10*np.log10(B)          # thermal noise floor (dBm)
    print(f'B = {B/1e6:4.1f} MHz   kTB = {N:6.1f} dBm   with NF = {N + NF:6.1f} dBm')

B = np.logspace(4, 8, 200)           # 10 kHz to 100 MHz
plt.semilogx(B, N0 + 10*np.log10(B), linewidth=1.5, label='thermal')
plt.semilogx(B, N0 + 10*np.log10(B) + NF, linewidth=1.5, label=f'NF = {NF} dB')
plt.xlabel(r'$B$ (Hz)'); plt.ylabel(r'$N$ (dBm)'); plt.legend()
plt.grid(True, which='both')
plt.show()`},

'budget-snr': {
  title:'SNR and margin from a link budget',
  what:'The received power $P_r=P_t+G_t+G_r-PL$ is the transmit power plus both antenna gains minus the path loss $PL$. The program prints the signal-to-noise ratio in $20$ MHz and the margin above $P_{\\min}=N+\\mathrm{SNR}_{\\min}$, the noise $N$ plus the least SNR that works.',
  try:'Add a wall of $13$ dB to $PL$. Predict whether the margin stays positive.',
  out:'Pr = -67.0 dBm   N = -101.0 dBm   SNR = 34.0 dB\nPmin = -85.0 dBm   margin = 18.0 dB',
  m:`% Link budget P_r = P_t + G_t + G_r - PL, then SNR and margin at the receiver
Pt = 20;  Gt = 10;  Gr = 3;  PL = 100;   % dBm, dBi, dBi, path loss (dB)
N = -174 + 10*log10(20e6);           % thermal floor in 20 MHz (dBm)
SNRmin = 16;                         % SNR the receiver needs (dB)
Pr = Pt + Gt + Gr - PL;              % received power (dBm)
Pmin = N + SNRmin;                   % sensitivity (dBm)
fprintf('Pr = %.1f dBm   N = %.1f dBm   SNR = %.1f dB\\n', Pr, N, Pr - N)
fprintf('Pmin = %.1f dBm   margin = %.1f dB\\n', Pmin, Pr - Pmin)

L = linspace(80, 130, 200);          % path loss (dB)
plot(L, Pt + Gt + Gr - L - Pmin, 'LineWidth', 1.5), hold on
yline(0, '--'), hold off, grid on    % zero margin: the link fails beyond here
xlabel('PL (dB)'), ylabel('margin (dB)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Link budget P_r = P_t + G_t + G_r - PL, then SNR and margin at the receiver
Pt, Gt, Gr, PL = 20, 10, 3, 100      # dBm, dBi, dBi, path loss (dB)
N = -174 + 10*np.log10(20e6)         # thermal floor in 20 MHz (dBm)
SNRmin = 16                          # SNR the receiver needs (dB)
Pr = Pt + Gt + Gr - PL               # received power (dBm)
Pmin = N + SNRmin                    # sensitivity (dBm)
print(f'Pr = {Pr:.1f} dBm   N = {N:.1f} dBm   SNR = {Pr - N:.1f} dB')
print(f'Pmin = {Pmin:.1f} dBm   margin = {Pr - Pmin:.1f} dB')

L = np.linspace(80, 130, 200)        # path loss (dB)
plt.plot(L, Pt + Gt + Gr - L - Pmin, linewidth=1.5)
plt.axhline(0, linestyle='--')       # zero margin: the link fails beyond here
plt.xlabel(r'$PL$ (dB)'); plt.ylabel('margin (dB)')
plt.grid(True)
plt.show()`},

'budget-wifi': {
  title:'A Wi-Fi link budget',
  what:'A $2.4$ GHz router sends $20$ dBm with $2$ dBi to a laptop $30$ m away, behind two walls of $3.4$ dB each. The program prints the path loss, the received power $P_r$ and the margin above the sensitivity $-82$ dBm.',
  try:'Set the number of walls to $4$. Predict the margin before you run it.',
  out:'PL = 76.4 dB   Pr = -54.4 dBm   margin = 27.6 dB\nPr = 3.6e-06 mW',
  m:`% A 2.4 GHz router and a laptop 30 m away, behind plasterboard walls
lam = 3e8/2.4e9;                     % wavelength (m)
Pt = 20;  Gt = 2;  Gr = 0;  Pmin = -82;   % dBm, dBi, dBi, sensitivity (dBm)
d = 30;  walls = 2;  Lw = 3.4;       % distance (m), wall count, loss per wall (dB)
PL = 20*log10(4*pi*d/lam) + walls*Lw;    % free space plus walls (dB)
Pr = Pt + Gt + Gr - PL;              % received power (dBm)
fprintf('PL = %.1f dB   Pr = %.1f dBm   margin = %.1f dB\\n', PL, Pr, Pr - Pmin)
fprintf('Pr = %.1e mW\\n', 10^(Pr/10))

dd = linspace(1, 100, 300);          % distance (m)
for w = 0:walls
    Pd = Pt + Gt + Gr - 20*log10(4*pi*dd/lam) - w*Lw;
    plot(dd, Pd, 'LineWidth', 1.5, 'DisplayName', sprintf('walls = %d', w)), hold on
end
yline(Pmin, '--', 'HandleVisibility', 'off'), hold off, grid on, legend
xlabel('d (m)'), ylabel('P_r (dBm)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# A 2.4 GHz router and a laptop 30 m away, behind plasterboard walls
lam = 3e8 / 2.4e9                    # wavelength (m)
Pt, Gt, Gr, Pmin = 20, 2, 0, -82     # dBm, dBi, dBi, sensitivity (dBm)
d, walls, Lw = 30, 2, 3.4            # distance (m), wall count, loss per wall (dB)
PL = 20*np.log10(4*np.pi*d/lam) + walls*Lw   # free space plus walls (dB)
Pr = Pt + Gt + Gr - PL               # received power (dBm)
print(f'PL = {PL:.1f} dB   Pr = {Pr:.1f} dBm   margin = {Pr - Pmin:.1f} dB')
print(f'Pr = {10**(Pr/10):.1e} mW')

dd = np.linspace(1, 100, 300)        # distance (m)
for w in range(walls + 1):
    Pd = Pt + Gt + Gr - 20*np.log10(4*np.pi*dd/lam) - w*Lw
    plt.plot(dd, Pd, linewidth=1.5, label=f'walls = {w}')
plt.axhline(Pmin, linestyle='--')    # sensitivity
plt.xlabel(r'$d$ (m)'); plt.ylabel(r'$P_r$ (dBm)'); plt.legend()
plt.grid(True)
plt.show()`},

/* -------------------------------------------------------------- 1.3 ---- */
'path-fspl': {
  title:'Free-space loss and the carrier',
  what:'The free-space loss between isotropic antennas is $PL_{\\text{fs}}=20\\log_{10}(4\\pi d/\\lambda)$. The program prints it at $d=100$ m for four carriers and draws it against distance.',
  try:'Set $d=200$ m. Predict how many dB every loss grows by.',
  out:'f =  0.9 GHz   lambda = 33.33 cm   PL = 71.5 dB\nf =  2.4 GHz   lambda = 12.50 cm   PL = 80.0 dB\nf =  5.8 GHz   lambda =  5.17 cm   PL = 87.7 dB\nf = 28.0 GHz   lambda =  1.07 cm   PL = 101.4 dB',
  m:`% Free-space path loss between isotropic antennas: 20 log10(4 pi d / lambda)
c = 3e8;  d = 100;                   % speed of light (m/s), distance (m)
for f = [0.9e9 2.4e9 5.8e9 28e9]
    lam = c/f;                       % wavelength (m)
    PL = 20*log10(4*pi*d/lam);       % free-space loss (dB)
    fprintf('f = %4.1f GHz   lambda = %5.2f cm   PL = %.1f dB\\n', f/1e9, 100*lam, PL)
end

dd = logspace(0, 4, 200);            % 1 m to 10 km
semilogx(dd, 20*log10(4*pi*dd*0.9e9/c), dd, 20*log10(4*pi*dd*28e9/c), 'LineWidth', 1.5)
legend('0.9 GHz', '28 GHz'), grid on
xlabel('d (m)'), ylabel('PL_{fs} (dB)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Free-space path loss between isotropic antennas: 20 log10(4 pi d / lambda)
c, d = 3e8, 100                      # speed of light (m/s), distance (m)
for f in [0.9e9, 2.4e9, 5.8e9, 28e9]:
    lam = c / f                      # wavelength (m)
    PL = 20*np.log10(4*np.pi*d/lam)  # free-space loss (dB)
    print(f'f = {f/1e9:4.1f} GHz   lambda = {100*lam:5.2f} cm   PL = {PL:.1f} dB')

dd = np.logspace(0, 4, 200)          # 1 m to 10 km
for f in [0.9e9, 28e9]:
    plt.semilogx(dd, 20*np.log10(4*np.pi*dd*f/c), linewidth=1.5, label=f'{f/1e9:g} GHz')
plt.xlabel(r'$d$ (m)')
plt.ylabel(r'$PL_{\\mathrm{fs}}$ (dB)')
plt.legend()
plt.grid(True, which='both')
plt.show()`},

'path-radius': {
  title:'The coverage radius of a cell',
  what:'Free space holds to $d_r=100$ m, and beyond it the loss grows by $10\\gamma$ dB a decade. The program prints the loss at $d_r$, the largest loss the budget allows and the radius where the loss reaches it.',
  try:'Change the carrier to $1800$ MHz. Predict how much the radius shrinks before you run it.',
  out:'PL(dr) = 71.5 dB\nPLmax  = 135.0 dB\nR      = 6.51 km',
  m:`% Log-distance path loss: free space up to dr, then 10*gamma dB per decade
c = 3e8;  f = 900e6;                 % speed of light (m/s), carrier (Hz)
lam = c/f;                           % wavelength (m)
Pt = 30;  G = 10;  Pmin = -95;       % dBm, Gt + Gr (dB), sensitivity (dBm)
dr = 100;  gam = 3.5;                % reference distance (m), exponent

PL0 = 20*log10(4*pi*dr/lam);         % free-space loss at dr (dB)
PLmax = Pt + G - Pmin;               % largest loss the budget allows (dB)
R = dr * 10^((PLmax - PL0)/(10*gam));   % distance where the loss reaches PLmax
fprintf('PL(dr) = %.1f dB\\n', PL0)
fprintf('PLmax  = %.1f dB\\n', PLmax)
fprintf('R      = %.2f km\\n', R/1000)

d = logspace(2, 4.5, 400);           % 100 m to about 30 km
Pr = Pt + G - (PL0 + 10*gam*log10(d/dr));   % received power (dBm)
semilogx(d, Pr, 'LineWidth', 1.5), hold on
yline(Pmin, '--')                    % sensitivity
xline(R, ':')                        % coverage radius
hold off, grid on
xlabel('d (m)'), ylabel('P_r (dBm)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Log-distance path loss: free space up to dr, then 10*gamma dB per decade
lam = 3e8 / 900e6                    # wavelength at 900 MHz (m)
Pt, G, Pmin = 30, 10, -95            # dBm, Gt + Gr (dB), sensitivity (dBm)
dr, gam = 100, 3.5                   # reference distance (m), exponent
PL0 = 20*np.log10(4*np.pi*dr/lam)    # free-space loss at dr (dB)
PLmax = Pt + G - Pmin                # largest loss the budget allows (dB)
R = dr * 10**((PLmax - PL0)/(10*gam))   # distance where the loss reaches PLmax
print(f'PL(dr) = {PL0:.1f} dB')
print(f'PLmax  = {PLmax:.1f} dB')
print(f'R      = {R/1000:.2f} km')

d = np.logspace(2, 4.5, 400)         # 100 m to about 30 km
plt.semilogx(d, Pt + G - (PL0 + 10*gam*np.log10(d/dr)), linewidth=1.5)
plt.axhline(Pmin, linestyle='--')    # sensitivity
plt.axvline(R, linestyle=':')        # coverage radius
plt.xlabel(r'$d$ (m)'); plt.ylabel(r'$P_r$ (dBm)')
plt.grid(True, which='both')
plt.show()`},

'path-exponent': {
  title:'How the exponent sets the radius',
  what:'The program keeps the budget of the last program and changes only the exponent $\\gamma$ beyond $d_r$. It prints the coverage radius for each $\\gamma$.',
  try:'Add $\\gamma=6$ to the list. Predict whether the radius drops below $1$ km.',
  out:'gamma = 2.0   R =   149.17 km\ngamma = 2.5   R =    34.59 km\ngamma = 3.0   R =    13.06 km\ngamma = 3.5   R =     6.51 km\ngamma = 4.0   R =     3.86 km\ngamma = 5.0   R =     1.86 km',
  m:`% The same budget as before, with the exponent beyond dr changed
lam = 3e8/900e6;                     % wavelength at 900 MHz (m)
PLmax = 30 + 10 - (-95);             % Pt + G - Pmin (dB)
dr = 100;                            % reference distance (m)
PL0 = 20*log10(4*pi*dr/lam);         % free-space loss at dr (dB)

gam_list = [2 2.5 3 3.5 4 5];
for gam = gam_list
    R = dr * 10^((PLmax - PL0)/(10*gam));   % coverage radius (m)
    fprintf('gamma = %.1f   R = %8.2f km\\n', gam, R/1000)
end

g = linspace(min(gam_list), max(gam_list), 200);
semilogy(g, dr * 10.^((PLmax - PL0)./(10*g)) / 1000, 'LineWidth', 1.5)
grid on, xlabel('\\gamma'), ylabel('R (km)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# The same budget as before, with the exponent beyond dr changed
lam = 3e8 / 900e6                    # wavelength at 900 MHz (m)
PLmax = 30 + 10 - (-95)              # Pt + G - Pmin (dB)
dr = 100                             # reference distance (m)
PL0 = 20*np.log10(4*np.pi*dr/lam)    # free-space loss at dr (dB)

gam_list = [2, 2.5, 3, 3.5, 4, 5]
for gam in gam_list:
    R = dr * 10**((PLmax - PL0)/(10*gam))   # coverage radius (m)
    print(f'gamma = {gam:.1f}   R = {R/1000:8.2f} km')

g = np.linspace(min(gam_list), max(gam_list), 200)
plt.semilogy(g, dr * 10**((PLmax - PL0)/(10*g)) / 1000, linewidth=1.5)
plt.xlabel(r'$\\gamma$')
plt.ylabel(r'$R$ (km)')
plt.grid(True, which='both')
plt.show()`},

/* -------------------------------------------------------------- 1.4 ---- */
'shadow-edge': {
  title:'Outage at the cell edge',
  what:'With Gaussian shadowing of spread $\\sigma$, a margin $M$ leaves an edge outage $Q(M/\\sigma)$, where $Q(x)$ is the standard Gaussian tail $P(Z>x)$. The program prints the outage for five margins and shades the tail for $M=8$ dB.',
  try:'Set $\\sigma=6$ dB. Predict which margin first gives an outage below $5\\%$.',
  out:'M =  0 dB   outage = 50.0 %   reliability =  50.0 %\nM =  4 dB   outage = 30.9 %   reliability =  69.1 %\nM =  8 dB   outage = 15.9 %   reliability =  84.1 %\nM = 12 dB   outage =  6.7 %   reliability =  93.3 %\nM = 16 dB   outage =  2.3 %   reliability =  97.7 %',
  m:`% Shadowing in dB is Gaussian: a margin M leaves an outage of Q(M/sigma)
Q = @(z) 0.5*erfc(z/sqrt(2));        % Gaussian tail
sigma = 8;                           % dB

for M = [0 4 8 12 16]
    p = Q(M/sigma);                  % outage probability
    fprintf('M = %2d dB   outage = %4.1f %%   reliability = %5.1f %%\\n', ...
            M, 100*p, 100*(1-p))
end

M = 8;
x = linspace(-40, 40, 801);          % power minus its mean (dB)
pdf = exp(-x.^2/(2*sigma^2)) / (sqrt(2*pi)*sigma);
plot(x, pdf, 'LineWidth', 1.5), hold on
tail = x <= -M;                      % below the sensitivity: outage
area(x(tail), pdf(tail), 'FaceAlpha', 0.4)
xline(-M, '--'), hold off, grid on
xlabel('received power minus its mean (dB)'), ylabel('pdf')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import erfc, sqrt

# Shadowing in dB is Gaussian: a margin M leaves an outage of Q(M/sigma)
Q = lambda z: 0.5*erfc(z/sqrt(2))    # Gaussian tail
sigma = 8                            # dB
for M in [0, 4, 8, 12, 16]:
    p = Q(M/sigma)                   # outage probability
    print(f'M = {M:2d} dB   outage = {100*p:4.1f} %   reliability = {100*(1-p):5.1f} %')

M = 8
x = np.linspace(-40, 40, 801)        # power minus its mean (dB)
pdf = np.exp(-x**2/(2*sigma**2)) / (sqrt(2*np.pi)*sigma)
plt.plot(x, pdf, linewidth=1.5)
tail = x <= -M                       # below the sensitivity: outage
plt.fill_between(x[tail], pdf[tail], alpha=0.4)
plt.axvline(-M, linestyle='--')
plt.xlabel('received power minus its mean (dB)'); plt.ylabel('pdf')
plt.grid(True)
plt.show()`},

'shadow-power': {
  title:'Transmit power for a target reliability',
  what:'A reliability $1-Q(z)$ at the edge needs a margin $M=z\\sigma$, where $Q(z)$ is the standard Gaussian tail $P(Z>z)$. The program prints $M$ and $P_t$ for three targets, with a mean edge loss of $125$ dB and $\\sigma=6$ dB.',
  try:'Set $\\sigma=8$ dB. Predict how much more power $95\\%$ needs.',
  out:'reliability = 90.0 %   M =  7.69 dB   Pt = 27.7 dBm\nreliability = 95.0 %   M =  9.87 dB   Pt = 29.9 dBm\nreliability = 99.0 %   M = 13.96 dB   Pt = 34.0 dBm',
  m:`% Transmit power for a target reliability at the edge: margin M = z*sigma
Q = @(z) 0.5*erfc(z/sqrt(2));        % Gaussian tail
PL = 125;  G = 10;  Pmin = -95;  sigma = 6;  % edge loss (dB), Gt + Gr (dB), dBm, dB

for z = [1.282 1.645 2.326]          % Q(z) = 0.10, 0.05, 0.01
    M = z*sigma;                     % fade margin (dB)
    Pt = Pmin + M + PL - G;          % transmit power (dBm)
    fprintf('reliability = %4.1f %%   M = %5.2f dB   Pt = %.1f dBm\\n', ...
            100*(1-Q(z)), M, Pt)
end

s = linspace(4, 12, 100);            % shadowing spread (dB)
plot(s, Pmin + 1.645*s + PL - G, 'LineWidth', 1.5), grid on
xlabel('\\sigma (dB)'), ylabel('P_t for 95 % at the edge (dBm)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import erfc, sqrt

# Transmit power for a target reliability at the edge: margin M = z*sigma
Q = lambda z: 0.5*erfc(z/sqrt(2))    # Gaussian tail
PL, G, Pmin, sigma = 125, 10, -95, 6 # mean edge loss (dB), Gt + Gr (dB), dBm, dB

for z in [1.282, 1.645, 2.326]:      # Q(z) = 0.10, 0.05, 0.01
    M = z*sigma                      # fade margin (dB)
    Pt = Pmin + M + PL - G           # transmit power (dBm)
    print(f'reliability = {100*(1-Q(z)):4.1f} %   M = {M:5.2f} dB   Pt = {Pt:.1f} dBm')

s = np.linspace(4, 12, 100)          # shadowing spread (dB)
plt.plot(s, Pmin + 1.645*s + PL - G, linewidth=1.5)
plt.xlabel(r'$\\sigma$ (dB)')
plt.ylabel(r'$P_t$ for 95 % at the edge (dBm)')
plt.grid(True)
plt.show()`},

'shadow-cover': {
  title:'Coverage of the whole cell',
  what:'The coverage $C=Q(a)+e^{(2-2ab)/b^2}\\,Q\\!\\left(\\frac{2-ab}{b}\\right)$ is the share of the cell area above the sensitivity, with $a=-M/\\sigma$, $b=10\\gamma\\log_{10}e/\\sigma$ and $Q$ the standard Gaussian tail. The program prints the edge reliability and $C$ for four margins.',
  try:'Set $\\gamma=2$. Predict whether $C$ at $M=8$ dB rises or falls.',
  out:'b = 1.90\nM =  0 dB   edge = 0.500   C = 0.755\nM =  4 dB   edge = 0.691   C = 0.869\nM =  8 dB   edge = 0.841   C = 0.941\nM = 12 dB   edge = 0.933   C = 0.978',
  m:`% Cell coverage: the share of the area above the sensitivity, path loss plus shadowing
Q = @(z) 0.5*erfc(z/sqrt(2));        % Gaussian tail
gam = 3.5;  sigma = 8;               % exponent, shadowing spread (dB)
b = 10*gam*log10(exp(1))/sigma;      % slope of the mean power, in sigmas
edge  = @(M) Q(-M/sigma);            % reliability at the edge
cover = @(M) Q(-M/sigma) + exp((2 + 2*M*b/sigma)/b^2) .* Q((2 + M*b/sigma)/b);

fprintf('b = %.2f\\n', b)
for M = [0 4 8 12]
    fprintf('M = %2d dB   edge = %.3f   C = %.3f\\n', M, edge(M), cover(M))
end

Ms = linspace(0, 20, 201);
plot(Ms, edge(Ms), Ms, cover(Ms), 'LineWidth', 1.5)
legend('edge', 'whole cell'), grid on
xlabel('margin M (dB)'), ylabel('reliability')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import erfc, sqrt

# Cell coverage: the share of the area above the sensitivity, path loss plus shadowing
Q = np.vectorize(lambda z: 0.5*erfc(z/sqrt(2)))   # Gaussian tail
gam, sigma = 3.5, 8                  # exponent, shadowing spread (dB)
b = 10*gam*np.log10(np.e)/sigma      # slope of the mean power, in sigmas
edge = lambda M: Q(-M/sigma)         # reliability at the edge
cover = lambda M: Q(-M/sigma) + np.exp((2 + 2*M*b/sigma)/b**2) * Q((2 + M*b/sigma)/b)

print(f'b = {b:.2f}')
for M in [0, 4, 8, 12]:
    print(f'M = {M:2d} dB   edge = {edge(M):.3f}   C = {cover(M):.3f}')

Ms = np.linspace(0, 20, 201)
plt.plot(Ms, edge(Ms), linewidth=1.5, label='edge')
plt.plot(Ms, cover(Ms), linewidth=1.5, label='whole cell')
plt.xlabel(r'margin $M$ (dB)'); plt.ylabel('reliability')
plt.legend(); plt.grid(True)
plt.show()`}

};
