/* ==========================================================================
   Code for Module 5: programs in MATLAB and Python
   One entry a program, keyed by a short name. Each program draws a figure
   from the section and prints the numbers the section computes, with the
   same wording in both languages, so `out` is one text for both. MATLAB uses
   no toolbox; Python uses NumPy and Matplotlib only. No program draws random
   numbers: the two languages generate different streams, so every sequence
   is written out or built by a fixed rule.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. A section closes with a code page (`CODE_BANKS_M5`) that
   pages through its programs.
   verify/code_check.py runs every entry in both languages and compares what
   it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M5 = {
  'm5-code-ss': ['ss-gain', 'ss-mseq', 'ss-jam'],
  'm5-code-cd': ['cd-users', 'cd-walsh', 'cd-share']
};

const CODE_M5 = {

/* -------------------------------------------------------------- 5.1 ---- */
'ss-gain': {
  title:'The processing gain of four systems',
  what:'The processing gain is $G=R_c/R_b$, with $R_c$ the chip rate and $R_b$ the data rate, and in decibels it is $10\\log_{10}G$. The program prints $G$ for GPS, IS-95, WCDMA and an $11$-chip 802.11 link.',
  try:'Change the GPS data rate to $100$ bit/s. Predict the new gain in dB.',
  out:'GPS     G = 20460.00 = 43.11 dB\nIS-95   G =   128.00 = 21.07 dB\nWCDMA   G =   314.75 = 24.98 dB\n802.11  G =    11.00 = 10.41 dB',
  m:`% Processing gain G = Rc/Rb of four spread-spectrum systems, as a ratio and in dB
names = {'GPS', 'IS-95', 'WCDMA', '802.11'};
Rc = [1.023e6 1.2288e6 3.84e6 11e6]; % chip rates (chip/s)
Rb = [50 9600 12200 1e6];            % data rates (bit/s)
G = Rc./Rb;                          % processing gain (ratio)
for k = 1:numel(names)
    fprintf('%-7s G = %8.2f = %5.2f dB\\n', names{k}, G(k), 10*log10(G(k)))
end

bar(10*log10(G)), set(gca, 'XTickLabel', names), grid on
ylabel('G (dB)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Processing gain G = Rc/Rb of four spread-spectrum systems, as a ratio and in dB
names = ['GPS', 'IS-95', 'WCDMA', '802.11']
Rc = np.array([1.023e6, 1.2288e6, 3.84e6, 11e6])   # chip rates (chip/s)
Rb = np.array([50, 9600, 12200, 1e6])              # data rates (bit/s)
G = Rc / Rb                                        # processing gain (ratio)
for name, g in zip(names, G):
    print(f'{name:7s} G = {g:8.2f} = {10*np.log10(g):5.2f} dB')

plt.bar(names, 10*np.log10(G)); plt.grid(True, axis='y')
plt.ylabel('$G$ (dB)')
plt.show()`},

'ss-mseq': {
  title:'A 31-chip code from a shift register',
  what:'A $5$-stage register with bits $a[n+5]=a[n+3]\\oplus a[n]$, the sum modulo $2$, repeats every $N=31$ chips. The program maps $a[n]$ to the chips $c[n]=1-2a[n]$ and prints the number of $-1$ chips, $R(0)$ and the range of $R(s)=\\sum_n c[n]\\,c[n+s]$ for $s=1$ to $30$.',
  try:'Start from $a=[0\\ 1\\ 1\\ 0\\ 1]$. Predict whether the range of $R(s)$ changes.',
  out:'chips = 31   minus ones = 16\nR(0) = 31\nR(s), s = 1 to 30: min -1   max -1',
  m:`% A 5-stage register, a[n+5] = a[n+3] xor a[n], and its autocorrelation over one period
N = 31;                              % period 2^5 - 1
a = [1 0 0 0 0];                     % start state (any non-zero state works)
for n = 1:N-5
    a(n+5) = xor(a(n+3), a(n));      % feedback
end
c = 1 - 2*a;                         % chips: bit 0 -> +1, bit 1 -> -1
R = zeros(1, N);
for s = 0:N-1
    R(s+1) = sum(c.*circshift(c, -s));   % R(s), indices taken modulo N
end
fprintf('chips = %d   minus ones = %d\\n', N, sum(c == -1))
fprintf('R(0) = %d\\n', R(1))
fprintf('R(s), s = 1 to %d: min %d   max %d\\n', N-1, min(R(2:end)), max(R(2:end)))

stem(0:N-1, R, 'filled'), grid on
xlabel('shift s'), ylabel('R(s)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# A 5-stage register, a[n+5] = a[n+3] xor a[n], and its autocorrelation over one period
N = 31                               # period 2^5 - 1
a = [1, 0, 0, 0, 0]                  # start state (any non-zero state works)
for n in range(N - 5):
    a.append(a[n+3] ^ a[n])          # feedback
c = 1 - 2*np.array(a)                # chips: bit 0 -> +1, bit 1 -> -1
R = np.array([np.sum(c*np.roll(c, -s)) for s in range(N)])   # indices modulo N
print(f'chips = {N}   minus ones = {np.sum(c == -1)}')
print(f'R(0) = {R[0]}')
print(f'R(s), s = 1 to {N-1}: min {R[1:].min()}   max {R[1:].max()}')

plt.stem(range(N), R)
plt.xlabel('shift $s$'); plt.ylabel('$R(s)$')
plt.grid(True)
plt.show()`},

'ss-jam': {
  title:'A tone jammer after despreading',
  what:'With $N$ chips, a tone of power $J$ and noise variance $\\sigma^2$ per chip give $P_b\\approx Q(\\sqrt{N/(J+\\sigma^2)})$ for a unit signal, $Q(x)$ the standard Gaussian tail. The program prints $P_b$ at $N=256$, $J=20$ dB, then the $N$ needed for $10^{-3}$ at $12$ dB.',
  try:'Set the target jammer to $20$ dB. Predict the code length needed.',
  out:'N = 256   J = 20 dB   Pb = 5.5e-02\nJ = 12 dB   N = 154 chips   gain = 21.9 dB',
  m:`% Error rate after despreading against a tone jammer, unit signal power per chip
Q = @(z) 0.5*erfc(z/sqrt(2));        % Gaussian tail
s2 = 0.25;                           % noise variance per chip
Pb = @(N, JdB) Q(sqrt(N./(10^(JdB/10) + s2)));   % error rate for N chips
fprintf('N = 256   J = 20 dB   Pb = %.1e\\n', Pb(256, 20))   % an example link
Jt = 12;  target = 1e-3;             % jammer level and error-rate target
N = 1:100000;                        % code lengths to try
n = N(find(Pb(N, Jt) <= target, 1)); % shortest code that meets the target
fprintf('J = %g dB   N = %d chips   gain = %.1f dB\\n', Jt, n, 10*log10(n))

N = 1:2*n;                           % plot up to twice the code length found
for J = [0 12 20]
    semilogy(N, Pb(N, J), 'LineWidth', 1.5, 'DisplayName', sprintf('J = %g dB', J))
    hold on
end
yline(target, '--', 'HandleVisibility', 'off'), hold off, grid on
ylim([1e-6 1]), legend, xlabel('chips per bit N'), ylabel('P_b')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import erfc, sqrt

# Error rate after despreading against a tone jammer, unit signal power per chip
Q = np.vectorize(lambda z: 0.5*erfc(z/sqrt(2)))   # Gaussian tail
s2 = 0.25                            # noise variance per chip
def Pb(N, JdB):                      # error rate for N chips
    return Q(np.sqrt(N / (10**(JdB/10) + s2)))
print(f'N = 256   J = 20 dB   Pb = {Pb(256, 20):.1e}')   # an example link
Jt, target = 12, 1e-3                # jammer level and error-rate target
N = np.arange(1, 100001)             # code lengths to try
n = N[np.argmax(Pb(N, Jt) <= target)]    # shortest code that meets the target
print(f'J = {Jt:g} dB   N = {n} chips   gain = {10*np.log10(n):.1f} dB')

N = np.arange(1, 2*n + 1)            # plot up to twice the code length found
for J in [0, 12, 20]:
    plt.semilogy(N, Pb(N, J), linewidth=1.5, label=f'J = {J:g} dB')
plt.axhline(target, linestyle='--'); plt.ylim(1e-6, 1); plt.legend()
plt.grid(True, which='both'); plt.xlabel('chips per bit $N$'); plt.ylabel('$P_b$')
plt.show()`},

/* -------------------------------------------------------------- 5.2 ---- */
'cd-users': {
  title:'More users, more errors',
  what:'Among $K$ users with random codes of $N$ chips, one user has the bit error rate $P_b\\approx Q\\big(1/\\sqrt{(K-1)/N+N_0/(2E_b)}\\big)$, with $Q(x)$ the standard Gaussian tail. The program prints $P_b$ for $K=1$ to $6$ at $N=64$ and an SNR per bit $E_b/N_0=10$ dB.',
  try:'Set $N=128$. Predict the largest $K$ that keeps $P_b$ below $10^{-3}$.',
  out:'K = 1   Pb = 3.9e-06\nK = 2   Pb = 4.7e-05\nK = 3   Pb = 2.3e-04\nK = 4   Pb = 6.6e-04\nK = 5   Pb = 1.4e-03\nK = 6   Pb = 2.6e-03\nlargest K with Pb <= 0.001: 4',
  m:`% Error rate of one user among K random-code users: variance (K-1)/N + N0/(2 Eb)
Q = @(z) 0.5*erfc(z/sqrt(2));        % Gaussian tail
N = 64;  EbN0 = 10;  target = 1e-3;  % chips per bit, SNR per bit (dB), target
Pb = @(K, N) Q(1./sqrt((K-1)/N + 1/(2*10^(EbN0/10))));   % error rate of one user
for K = 1:6
    fprintf('K = %d   Pb = %.1e\\n', K, Pb(K, N))
end
K = 1:N;                             % possible numbers of users
fprintf('largest K with Pb <= %g: %d\\n', target, K(find(Pb(K, N) <= target, 1, 'last')))

for n = N./[4 2 1]                   % three code lengths
    semilogy(1:n, Pb(1:n, n), 'LineWidth', 1.5, 'DisplayName', sprintf('N = %g', n))
    hold on
end
yline(target, '--', 'HandleVisibility', 'off'), hold off, grid on
ylim([1e-6 1]), legend, xlabel('users K'), ylabel('P_b')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import erfc, sqrt

# Error rate of one user among K random-code users: variance (K-1)/N + N0/(2 Eb)
Q = np.vectorize(lambda z: 0.5*erfc(z/sqrt(2)))   # Gaussian tail
N, EbN0, target = 64, 10, 1e-3       # chips per bit, SNR per bit (dB), target
def Pb(K, N):                        # error rate of one user
    return Q(1 / np.sqrt((K - 1)/N + 1/(2*10**(EbN0/10))))
for K in range(1, 7):
    print(f'K = {K}   Pb = {Pb(K, N):.1e}')
K = np.arange(1, N + 1)              # possible numbers of users
print(f'largest K with Pb <= {target:g}: {K[Pb(K, N) <= target][-1]}')

for n in [N//4, N//2, N]:            # three code lengths
    plt.semilogy(np.arange(1, n + 1), Pb(np.arange(1, n + 1), n),
                 linewidth=1.5, label=f'N = {n:g}')
plt.axhline(target, linestyle='--')
plt.ylim(1e-6, 1); plt.legend(); plt.grid(True, which='both')
plt.xlabel('users $K$'); plt.ylabel('$P_b$')
plt.show()`},

'cd-walsh': {
  title:'Two Walsh users, aligned and late',
  what:'The Walsh matrix has $H_1=[1]$ and $H_{2N}$ with the block rows $(H_N,\\,H_N)$ and $(H_N,\\,-H_N)$, whose rows are orthogonal codes of length $N$. The program prints the despread sums $y_1$ and $y_2$, then the largest change in $y_1/N$ when user $2$ is $s$ chips late.',
  try:'Give user $2$ row $4$ of $H$. Predict whether the largest change grows.',
  out:'y1 = 8 -8 8\ny2 = 8 8 -8\nlargest change in y1/N = 0.25',
  m:`% Two users on two rows of the Walsh matrix H8, three bits each, aligned in time
H = 1;                               % H1
for k = 1:3, H = [H H; H -H]; end    % H8 by the recursion
N = size(H, 2);                      % chips per bit
c1 = H(2,:);  c2 = H(3,:);           % codes of users 1 and 2
b1 = [1 -1 1];  b2 = [1 1 -1];       % bits sent
X = b1(:)*c1 + b2(:)*c2;             % chips on the air, one row a bit
y1 = X*c1';  y2 = X*c2';             % the two despreaders
fprintf('y1 = %d %d %d\\n', y1)
fprintf('y2 = %d %d %d\\n', y2)

% user 2 late by s chips with a different bit: its old bit leaks into y1/N
D = 2*arrayfun(@(s) sum(c1(s+1:N).*c2(1:N-s)), 1:N-1)/N;   % change in y1/N
fprintf('largest change in y1/N = %.2f\\n', max(abs(D)))

stem(1:N-1, D, 'filled'), grid on
xlabel('user 2 late by s chips'), ylabel('change in y_1/N')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Two users on two rows of the Walsh matrix H8, three bits each, aligned in time
H = np.array([[1]])                  # H1
for k in range(3):
    H = np.block([[H, H], [H, -H]])  # H8 by the recursion
N = H.shape[1]                       # chips per bit
c1, c2 = H[1], H[2]                  # codes of users 1 and 2
b1, b2 = [1, -1, 1], [1, 1, -1]      # bits sent
X = np.outer(b1, c1) + np.outer(b2, c2)   # chips on the air, one row a bit
y1, y2 = X @ c1, X @ c2              # the two despreaders
print('y1 =', *y1); print('y2 =', *y2)

# user 2 late by s chips with a different bit: its old bit leaks into y1/N
D = 2*np.array([np.sum(c1[s:] * c2[:N-s]) for s in range(1, N)]) / N   # change in y1/N
print(f'largest change in y1/N = {np.abs(D).max():.2f}')

plt.stem(range(1, N), D)
plt.xlabel('user 2 late by $s$ chips'); plt.ylabel('change in $y_1/N$'); plt.grid(True)
plt.show()`},

'cd-share': {
  title:'Three ways to share the band',
  what:'With interference only, $P_b=Q(\\sqrt{\\mathrm{SIR}})$, where $Q(x)$ is the standard Gaussian tail and SIR the signal-to-interference ratio. The program prints how many users $K$ meet $P_b\\le10^{-2}$ at $N=64$ chips with synchronous random codes ($N/(K-1)$), asynchronous ones ($3N/(K-1)$) and Walsh codes.',
  try:'Set $N=128$. Predict the three counts.',
  out:'synchronous random   K = 12\nasynchronous random  K = 36\nWalsh, aligned       K = 64\nmean of e^2 + (1-e)^2 over offsets e = 0.667',
  m:`% Users that fit at Pb = 1e-2 with interference only: Pb = Q(sqrt(SIR))
Q = @(z) 0.5*erfc(z/sqrt(2));        % Gaussian tail
N = 64;  target = 1e-2;              % chips per bit, error-rate target
K = 2:5*N;                           % numbers of users to try
sir = {N./(K-1), 3*N./(K-1)};        % synchronous; asynchronous: 2/3 * 1/2 gives 3
names = {'synchronous random', 'asynchronous random'};
for i = 1:2
    p = Q(sqrt(sir{i}));             % error rate against K
    fprintf('%-20s K = %d\\n', names{i}, K(find(p <= target, 1, 'last')))
    semilogy(K(1:N-1), p(1:N-1), 'LineWidth', 1.5, 'DisplayName', names{i}), hold on
end
fprintf('%-20s K = %d\\n', 'Walsh, aligned', N)
e = ((1:1000) - 0.5)/1000;           % chip offsets as fractions of a chip
fprintf('mean of e^2 + (1-e)^2 over offsets e = %.3f\\n', mean(e.^2 + (1-e).^2))

yline(target, '--', 'HandleVisibility', 'off')
xline(N, ':', 'LineWidth', 1.5, 'DisplayName', 'Walsh, aligned'), hold off, grid on
ylim([1e-4 1]), legend, xlabel('users K'), ylabel('P_b')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import erfc, sqrt

# Users that fit at Pb = 1e-2 with interference only: Pb = Q(sqrt(SIR))
Q = np.vectorize(lambda z: 0.5*erfc(z/sqrt(2)))   # Gaussian tail
N, target = 64, 1e-2                 # chips per bit, error-rate target
K = np.arange(2, 5*N + 1)            # numbers of users to try
sir = [N/(K - 1), 3*N/(K - 1)]       # synchronous; asynchronous: 2/3 * 1/2 gives 3
names = ['synchronous random', 'asynchronous random']
for name, s in zip(names, sir):
    p = Q(np.sqrt(s))                # error rate against K
    print(f'{name:20s} K = {K[p <= target][-1]}')
    plt.semilogy(K[:N-1], p[:N-1], linewidth=1.5, label=name)
print(f'{"Walsh, aligned":20s} K = {N}')
e = (np.arange(1, 1001) - 0.5) / 1000    # chip offsets as fractions of a chip
print(f'mean of e^2 + (1-e)^2 over offsets e = {np.mean(e**2 + (1-e)**2):.3f}')
plt.axhline(target, ls='--'); plt.axvline(N, ls=':', label='Walsh, aligned')
plt.ylim(1e-4, 1); plt.legend(); plt.grid(True, which='both')
plt.xlabel('users $K$'); plt.ylabel('$P_b$')
plt.show()`}

};
